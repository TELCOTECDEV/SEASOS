const User = require('../../models/Users/user');
const Boat = require('../boat/boatSchema');
const fileService = require('../../services/fileService');
const { tokenForUser } = require('../../utils/tokengenerator');

class AuthService {
  _forbidden(message) {
    const err = new Error(message);
    err.status = 403;
    return err;
  }

  _normalizeNationality(value) {
    const normalized = String(value || 'TUNISIAN').trim().toUpperCase();
    return normalized === 'FOREIGN' ? 'FOREIGN' : 'TUNISIAN';
  }

  _normalizeIdentityType(value, nationality) {
    const fallback = nationality === 'FOREIGN' ? 'PASSPORT' : 'CIN';
    const normalized = String(value || fallback).trim().toUpperCase();
    if (!['CIN', 'PASSPORT'].includes(normalized)) return fallback;
    return normalized;
  }

  _parseSpecifications(body = {}) {
    const direct = body.specifications && typeof body.specifications === 'object'
      ? body.specifications
      : {};

    const fields = [
      'length',
      'width',
      'draft',
      'weight',
      'maxPassengers',
      'yearBuilt',
      'engineType',
      'enginePower',
    ];

    const result = {};
    for (const field of fields) {
      let raw = direct[field];
      if ((raw === undefined || raw === null || raw === '') && body[`specifications.${field}`] !== undefined) {
        raw = body[`specifications.${field}`];
      }

      if (raw === undefined || raw === null || String(raw).trim() === '') continue;

      if (field === 'engineType') {
        result[field] = String(raw).trim();
      } else {
        const number = Number(raw);
        if (!Number.isNaN(number)) result[field] = number;
      }
    }

    return Object.keys(result).length > 0 ? result : null;
  }

  _collectUploads(files = {}) {
    const identityDocs = files.identityDocument || [];
    const boatDocs = files.boatDocuments || [];
    const genericFiles = files.files || [];
    return {
      identityDocs,
      boatDocs: [...boatDocs, ...genericFiles],
    };
  }

  _collectUniqueIds(values = []) {
    const set = new Set();
    for (const value of values) {
      if (!value) continue;
      set.add(String(value));
    }
    return [...set];
  }

  async _deleteFilesSafe(fileIds = []) {
    let deleted = 0;
    let failed = 0;

    for (const fileId of fileIds) {
      try {
        await fileService.deleteFile(fileId);
        deleted += 1;
      } catch (err) {
        failed += 1;
        console.warn("[OwnerRejectCleanup] deleteFile failed:", String(fileId), err.message);
      }
    }

    return { deleted, failed };
  }

  async _purgeRejectedOwnerData(user) {
    const ownerId = user?._id;
    if (!ownerId) return null;

    const boats = await Boat.find({
      $or: [
        { ownerUser: ownerId },
        ...(user.ownedBoat ? [{ _id: user.ownedBoat }] : []),
      ],
    })
      .select("_id documents")
      .lean();

    const boatIds = this._collectUniqueIds([
      ...boats.map((boat) => boat?._id),
      user.ownedBoat,
    ]);

    const fileIds = this._collectUniqueIds([
      ...(Array.isArray(user.kycDocuments) ? user.kycDocuments : []),
      ...boats.flatMap((boat) =>
        Array.isArray(boat?.documents) ? boat.documents : []
      ),
    ]);

    if (boatIds.length > 0) {
      await Boat.deleteMany({ _id: { $in: boatIds } });
    }

    await User.deleteOne({ _id: ownerId });

    const fileCleanup = await this._deleteFilesSafe(fileIds);

    return {
      deletedUserId: String(ownerId),
      deletedBoatCount: boatIds.length,
      deletedFileCount: fileCleanup.deleted,
      failedFileDeleteCount: fileCleanup.failed,
    };
  }

  async registerOwnerApplication(body, files) {
    const fullname = String(body?.fullname || '').trim();
    const email = String(body?.email || '').trim().toLowerCase();
    const password = String(body?.password || '').trim();
    const phoneRaw = String(body?.phone || '').trim();
    const address = String(body?.address || '').trim();

    const serialNumber = String(body?.serialNumber || '').trim().toUpperCase();
    const boatName = String(body?.name || '').trim();
    const boatType = String(body?.type || 'other').trim();

    const nationality = this._normalizeNationality(body?.nationality);
    const identityType = this._normalizeIdentityType(body?.identityType, nationality);
    const identityNumber = String(body?.identityNumber || body?.ownerCin || '').trim();

    if (!fullname || !email || !password || !phoneRaw || !address) {
      throw new Error('Informations proprietaire incompletes');
    }
    if (!serialNumber || !boatName) {
      throw new Error('Informations bateau incompletes');
    }
    if (!identityNumber) {
      throw new Error('CIN ou passeport est requis');
    }
    if (nationality === 'TUNISIAN' && identityType !== 'CIN') {
      throw new Error('Pour un tunisien, le type d identite doit etre CIN');
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throw new Error('Email deja utilise');
    }

    const existingBoat = await Boat.findOne({ serialNumber });
    if (existingBoat) {
      throw new Error('Numero de serie deja utilise');
    }

    const { identityDocs, boatDocs } = this._collectUploads(files);
    if (identityDocs.length === 0 && boatDocs.length === 0) {
      throw new Error('Au moins un document scanne est requis');
    }

    const user = await User.create({
      fullname,
      email,
      password,
      phone: Number(phoneRaw),
      address,
      role: 'OWNER',
      nationality,
      identityType,
      identityNumber,
      verificationStatus: 'PENDING',
    });

    const boat = await Boat.create({
      serialNumber,
      name: boatName,
      type: boatType,
      ownerUser: user._id,
      ownerName: fullname,
      ownerCin: identityNumber,
      ownerIdentityType: identityType,
      ownerIdentityNumber: identityNumber,
      ownerPhone: phoneRaw,
      specifications: this._parseSpecifications(body),
      status: 'unavailable',
      isActive: false,
    });

    const fileIds = [];
    for (const file of identityDocs) {
      const saved = await fileService.saveBateauFile(file, boat._id, 'Document identite proprietaire');
      fileIds.push(saved._id);
    }
    for (const file of boatDocs) {
      const saved = await fileService.saveBateauFile(file, boat._id, 'Carte grise / document bateau');
      fileIds.push(saved._id);
    }

    if (fileIds.length > 0) {
      boat.documents = fileIds;
      await boat.save();
      user.kycDocuments = fileIds;
    }
    user.ownedBoat = boat._id;
    await user.save();

    const safeUser = {
      id: user._id,
      fullname: user.fullname,
      email: user.email,
      role: user.role,
      verificationStatus: user.verificationStatus,
      nationality: user.nationality,
      identityType: user.identityType,
    };

    return {
      user: safeUser,
      boat: {
        id: boat._id,
        serialNumber: boat.serialNumber,
        name: boat.name,
        isActive: boat.isActive,
        status: boat.status,
      },
    };
  }

  async getPendingOwnerApplications() {
    return User.find({ role: 'OWNER', verificationStatus: 'PENDING' })
      .select('-password')
      .populate('ownedBoat')
      .populate('kycDocuments');
  }

  async reviewOwnerApplication({ userId, decision, note }) {
    const normalizedDecision = String(decision || '').trim().toUpperCase();
    if (!['APPROVED', 'REJECTED'].includes(normalizedDecision)) {
      throw new Error('Decision invalide');
    }

    const user = await User.findOne({ _id: userId, role: 'OWNER' });
    if (!user) {
      throw new Error('Proprietaire non trouve');
    }

    if (normalizedDecision === 'REJECTED') {
      const cleanup = await this._purgeRejectedOwnerData({
        ...user.toObject(),
        verificationNote: note && String(note).trim() ? String(note).trim() : null,
      });
      return {
        deleted: true,
        decision: normalizedDecision,
        cleanup,
      };
    }

    user.verificationStatus = normalizedDecision;
    user.verificationNote = note && String(note).trim() ? String(note).trim() : null;
    await user.save();

    if (user.ownedBoat) {
      await Boat.findByIdAndUpdate(user.ownedBoat, {
        isActive: true,
        status: 'available',
      });
    }

    return User.findById(user._id)
      .select('-password')
      .populate('ownedBoat')
      .populate('kycDocuments');
  }

  async login(email, password) {
    if (!email || !password) {
      throw new Error('All fields are required');
    }

    const user = await User.findOne({ email: String(email).trim().toLowerCase() });
    if (!user) {
      throw new Error('Incorrect password or email');
    }
    if (user.isActive === false) {
      throw this._forbidden(user.disabledReason || 'Compte desactive par administrateur');
    }

    const isMatch = await user.comparePasswords(String(password).trim());
    if (!isMatch) {
      throw new Error('Incorrect password');
    }

    const allowedRoles = ['ADMIN', 'AGENT', 'INSPECTOR', 'OWNER'];
    if (!allowedRoles.includes(user.role)) {
      throw this._forbidden(`Access forbidden: role ${user.role} is not allowed`);
    }

    if (user.role === 'OWNER') {
      if (user.verificationStatus === 'PENDING') {
        throw this._forbidden('Compte en attente de validation administrateur');
      }
      if (user.verificationStatus === 'REJECTED') {
        throw this._forbidden(user.verificationNote || 'Compte refuse par administrateur');
      }
    }

    const token = tokenForUser(user);
    return { user, token };
  }

  async verifyRole(token, allowedRoles = []) {
    const user = await this.verifyToken(token);
    if (!allowedRoles.includes(user.role)) {
      throw new Error(`Access forbidden: role ${user.role} is not allowed`);
    }
    return user;
  }
}

module.exports = new AuthService();
