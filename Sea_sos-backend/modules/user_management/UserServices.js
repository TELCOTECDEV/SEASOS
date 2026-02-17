// services/UserService.js
const User = require("../../models/Users/user");
const Boat = require("../boat/boatSchema");
const { getIO } = require("../../real_time/socket.server");
const NotificationService = require("../notification/notification.service");
const AdminFactory = require("../../factories/models/AdminFactory");
const AgentFactory = require("../../factories/models/AgentFactory");
const InspectorFactory = require("../../factories/models/InspectorFactory");

class UserService {
  getFactoryByRole(role) {
    const normalizedRole = String(role || "").trim().toUpperCase();
    switch (normalizedRole) {
      case "ADMIN":
        return new AdminFactory();
      case "AGENT":
        return new AgentFactory();
      case "INSPECTOR":
        return new InspectorFactory();
      default:
        throw new Error("Role non reconnu");
    }
  }

  async createUser(userData) {
    const normalizedRole = String(userData?.role || "").trim().toUpperCase();
    const factory = this.getFactoryByRole(normalizedRole);
    return factory.createUser({ ...userData, role: normalizedRole });
  }

  async performRoleAction(role) {
    const factory = this.getFactoryByRole(role);
    return factory.roleSpecificAction();
  }

  async findAllUsers({
    page = 0,
    size = 10,
    search = "",
    role = "",
    status = "",
  } = {}) {
    const query = {};
    const normalizedRole = String(role || "").trim().toUpperCase();
    if (normalizedRole) query.role = normalizedRole;

    const normalizedStatus = String(status || "").trim().toUpperCase();
    if (normalizedStatus === "ACTIVE") query.isActive = true;
    if (normalizedStatus === "INACTIVE") query.isActive = false;

    const searchText = String(search || "").trim();
    if (searchText) {
      query.$or = [
        { fullname: { $regex: searchText, $options: "i" } },
        { email: { $regex: searchText, $options: "i" } },
        { identityNumber: { $regex: searchText, $options: "i" } },
      ];
    }

    const safePage = Number.isFinite(Number(page)) ? Math.max(0, Number(page)) : 0;
    const safeSize = Number.isFinite(Number(size))
      ? Math.max(1, Math.min(100, Number(size)))
      : 10;

    const totalItems = await User.countDocuments(query);
    const users = await User.find(query)
      .select("-password")
      .sort({ createdAt: -1 })
      .skip(safePage * safeSize)
      .limit(safeSize);

    return {
      data: users,
      totalItems,
      totalPages: Math.ceil(totalItems / safeSize) || 1,
      currentPage: safePage,
      size: safeSize,
    };
  }

  async findUserByEmail(email) {
    return User.findOne({ email }).select("-password");
  }

  async findUserById(id) {
    return User.findById(id).select("-password");
  }

  async updateUser(id, data) {
    const allowedUpdates = ["fullname", "address", "phone", "gender", "role", "email"];

    const updates = {};
    Object.keys(data || {}).forEach((key) => {
      if (allowedUpdates.includes(key)) {
        updates[key] = data[key];
      }
    });

    if (Object.keys(updates).length === 0) {
      return null;
    }

    return User.findByIdAndUpdate(
      id,
      { $set: updates },
      {
        new: true,
        runValidators: true,
        context: "query",
        select: "-password",
      }
    );
  }

  async deleteUser(id) {
    return User.findByIdAndRemove(id);
  }

  async getUsersByRole(role) {
    const normalizedRole = String(role || "").trim().toUpperCase();
    return User.find({ role: normalizedRole, isActive: { $ne: false } }).select("-password");
  }

  async requestOwnerPosition(ownerId, { requestedBy, note = "" } = {}) {
    const owner = await User.findOne({
      _id: ownerId,
      role: "OWNER",
      isActive: { $ne: false },
    }).select("-password");

    if (!owner) {
      throw new Error("Proprietaire actif non trouve");
    }

    const requestedAt = new Date();
    owner.lastPositionRequestedAt = requestedAt;
    owner.lastPositionRequestedBy = requestedBy || null;
    owner.lastPositionRequestNote = note ? String(note).trim() : null;
    await owner.save();

    const requestNotification =
      await NotificationService.createOwnerPositionRequestNotification({
        ownerUserId: owner._id,
        requestedBy,
        note: owner.lastPositionRequestNote,
        requestedAt,
      });

    let socketEmitted = false;
    try {
      const io = getIO();
      io.to(`USER_${String(owner._id)}`).emit("OWNER_POSITION_REQUESTED", {
        requestId: String(requestNotification._id),
        ownerUserId: String(owner._id),
        requestedAt: requestedAt.toISOString(),
        note: owner.lastPositionRequestNote,
      });
      socketEmitted = true;
    } catch (_) {
      socketEmitted = false;
    }

    return {
      owner,
      requestedAt,
      socketEmitted,
      notificationId: requestNotification?._id || null,
    };
  }

  async getPendingOwnerPositionRequests(ownerUserId) {
    const owner = await User.findOne({
      _id: ownerUserId,
      role: "OWNER",
      isActive: { $ne: false },
    }).select("_id");

    if (!owner) {
      throw new Error("Proprietaire actif non trouve");
    }

    return NotificationService.getPendingOwnerPositionRequests(owner._id);
  }

  async submitOwnerPositionResponse(
    ownerUserId,
    {
      requestId,
      latitude,
      longitude,
      accuracy = null,
      speed = null,
      source = "mobile_seasos",
    } = {}
  ) {
    const owner = await User.findOne({
      _id: ownerUserId,
      role: "OWNER",
      isActive: { $ne: false },
    });
    if (!owner) {
      throw new Error("Proprietaire actif non trouve");
    }

    const lat = Number(latitude);
    const lng = Number(longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      throw new Error("Latitude/longitude invalides");
    }
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      throw new Error("Latitude/longitude hors limites");
    }

    const safeAccuracy = Number.isFinite(Number(accuracy)) ? Number(accuracy) : null;
    const safeSpeed = Number.isFinite(Number(speed)) ? Number(speed) : null;
    const now = new Date();

    let handledRequest = null;
    if (requestId) {
      handledRequest = await NotificationService.markOwnerPositionRequestAsRead({
        notificationId: requestId,
        ownerUserId: owner._id,
      });
      if (!handledRequest) {
        throw new Error("Demande de position introuvable ou deja traitee");
      }
    } else {
      const pending = await NotificationService.getPendingOwnerPositionRequests(owner._id);
      if (pending.length > 0) {
        handledRequest = await NotificationService.markOwnerPositionRequestAsRead({
          notificationId: pending[0]._id,
          ownerUserId: owner._id,
        });
      }
    }

    owner.lastKnownPositionLatitude = lat;
    owner.lastKnownPositionLongitude = lng;
    owner.lastKnownPositionAccuracy = safeAccuracy;
    owner.lastKnownPositionSpeed = safeSpeed;
    owner.lastKnownPositionAt = now;
    owner.lastPositionSource = String(source || "mobile_seasos").trim() || "mobile_seasos";
    await owner.save();

    const responsePayload = {
      ownerUserId: String(owner._id),
      ownerName: owner.fullname || null,
      ownerEmail: owner.email || null,
      requestId: handledRequest ? String(handledRequest._id) : null,
      position: {
        latitude: lat,
        longitude: lng,
        accuracy: safeAccuracy,
        speed: safeSpeed,
        capturedAt: now.toISOString(),
        source: owner.lastPositionSource,
      },
    };

    try {
      const io = getIO();
      io.to("ROLE_ADMIN").emit("OWNER_POSITION_UPDATED", responsePayload);

      if (handledRequest?.senderUser) {
        io.to(`USER_${String(handledRequest.senderUser)}`).emit(
          "OWNER_POSITION_UPDATED",
          responsePayload
        );
      }
    } catch (_) {}

    return {
      owner: await User.findById(owner._id).select("-password"),
      requestId: responsePayload.requestId,
      position: responsePayload.position,
    };
  }

  async deactivateUserAccount(userId, { reason, disabledBy } = {}) {
    const normalizedReason = String(reason || "").trim();
    if (!normalizedReason) {
      throw new Error("Motif de desactivation requis");
    }

    const user = await User.findById(userId);
    if (!user) throw new Error("Utilisateur non trouve");
    if (String(user._id) === String(disabledBy)) {
      throw new Error("Auto-desactivation admin non autorisee");
    }

    user.isActive = false;
    user.disabledReason = normalizedReason;
    user.disabledAt = new Date();
    user.disabledBy = disabledBy || null;
    await user.save();

    if (String(user.role || "").toUpperCase() === "OWNER") {
      await Boat.updateMany(
        { ownerUser: user._id },
        { $set: { isActive: false, status: "unavailable" } }
      );
    }

    return User.findById(user._id).select("-password");
  }

  async reactivateUserAccount(userId) {
    const user = await User.findById(userId);
    if (!user) throw new Error("Utilisateur non trouve");

    user.isActive = true;
    user.disabledReason = null;
    user.disabledAt = null;
    user.disabledBy = null;
    await user.save();

    return User.findById(user._id).select("-password");
  }
}

module.exports = new UserService();

