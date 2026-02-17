// controllers/boatController.js - COMPLET ET CORRIGÉ

const Boat = require("./boatSchema");
const User = require("../../models/Users/user");
const mongoose = require("mongoose");
const fileService = require("../../services/fileService"); // IMPORTER fileService
const pdfReportService = require("../../services/pdfReportService");
const NotificationService = require("../notification/notification.service");
const { getIO } = require("../../real_time/socket.server");

// ============================================
// 📊 FONCTION PAGINATION
// ============================================
const paginate = async (Model, query, page, size, populate = "") => {
  const totalElements = await Model.countDocuments(query);
  const data = await Model.find(query)
    .populate(populate)
    .skip(page * size)
    .limit(size);

  return {
    content: data,
    totalPages: Math.ceil(totalElements / size),
    totalElements,
    page,
    size,
  };
};

// ============================================
// 🔹 HELPER - LOG DEBUG
// ============================================
function debugLog(message, data = "") {
  console.log(`${message} ${data ? JSON.stringify(data, null, 2) : ""}`);
}

function normalizeReviewNote(note) {
  const normalized = String(note || "").trim();
  return normalized.length ? normalized : null;
}

function parseOwnerCorrectionUpdates(body = {}, currentBoat = null) {
  const updates = {};
  const touchedFields = [];

  if (body?.name !== undefined) {
    const nextName = String(body.name || "").trim();
    if (nextName) {
      updates.name = nextName;
      touchedFields.push("name");
    }
  }

  if (body?.type !== undefined) {
    const nextType = String(body.type || "").trim();
    if (nextType) {
      updates.type = nextType;
      touchedFields.push("type");
    }
  }

  if (body?.ownerPhone !== undefined) {
    const nextPhone = String(body.ownerPhone || "").trim();
    if (nextPhone) {
      updates.ownerPhone = nextPhone;
      touchedFields.push("ownerPhone");
    }
  }

  const nextTypeForSpecs = updates.type || currentBoat?.type;
  const parsedSpecs = normalizeSpecificationsByBoatType(
    nextTypeForSpecs,
    parseSpecificationsFromBody(body)
  );
  if (parsedSpecs) {
    updates.specifications = parsedSpecs;
    touchedFields.push("specifications");
  }

  return {
    updates,
    touchedFields: [...new Set(touchedFields)],
  };
}

async function notifyOwnerBoatStatusChange({
  boat,
  isActive,
  note = "",
  changedBy = null,
}) {
  if (!boat?.ownerUser) {
    return { notificationId: null, socketEmitted: false };
  }

  const changedAt = new Date();
  const persisted = await NotificationService.createOwnerBoatStatusNotification({
    ownerUserId: boat.ownerUser,
    changedBy,
    boatId: boat._id,
    boatName: boat.name,
    serialNumber: boat.serialNumber,
    isActive,
    note,
    changedAt,
  });

  let socketEmitted = false;
  try {
    const io = getIO();
    io.to(`USER_${String(boat.ownerUser)}`).emit("OWNER_BOAT_STATUS_CHANGED", {
      notificationId: persisted?._id ? String(persisted._id) : null,
      boatId: String(boat._id),
      boatName: boat.name || null,
      serialNumber: boat.serialNumber || null,
      isActive: isActive === true,
      note: normalizeReviewNote(note),
      changedAt: changedAt.toISOString(),
    });
    socketEmitted = true;
  } catch (_) {
    socketEmitted = false;
  }

  return {
    notificationId: persisted?._id ? String(persisted._id) : null,
    socketEmitted,
  };
}

function parseSpecificationsFromBody(body = {}) {
  const fields = [
    "length",
    "width",
    "draft",
    "weight",
    "maxPassengers",
    "yearBuilt",
    "engineType",
    "enginePower",
  ];

  const specs = {};
  for (const field of fields) {
    const raw = body[`specifications.${field}`] ?? body?.specifications?.[field];
    if (raw === undefined || raw === null || String(raw).trim() === "") continue;
    if (field === "engineType") {
      specs[field] = String(raw).trim();
    } else {
      const number = Number(raw);
      if (!Number.isNaN(number)) specs[field] = number;
    }
  }

  return Object.keys(specs).length ? specs : null;
}

function normalizeSpecificationsByBoatType(type, specs) {
  if (!specs || typeof specs !== "object") return null;
  const normalized = { ...specs };
  const boatType = String(type || "").trim().toLowerCase();

  // Voilier: pas de poids moteur / type moteur / puissance moteur.
  if (boatType === "sailboat") {
    delete normalized.weight;
    delete normalized.engineType;
    delete normalized.enginePower;
  }

  return Object.keys(normalized).length ? normalized : null;
}

async function buildOwnerBoatAuditContext(req) {
  if (!req.user) {
    const err = new Error("Unauthorized");
    err.statusCode = 401;
    throw err;
  }

  const role = String(req.user.role || "").toUpperCase();
  const isPrivileged = ["ADMIN", "AGENT"].includes(role);

  const ownerUserIdRaw = String(req.query?.ownerUserId || "").trim();
  const ownerNameRaw = String(req.query?.ownerName || "").trim();
  const ownerCinRaw = String(req.query?.ownerCin || "").trim();

  const query = {};
  const filters = {
    ownerUserId: ownerUserIdRaw || null,
    ownerName: ownerNameRaw || null,
    ownerCin: ownerCinRaw || null,
  };

  if (!isPrivileged) {
    query.ownerUser = req.user._id;
    filters.ownerUserId = String(req.user._id);
    filters.ownerName = null;
    filters.ownerCin = null;
  } else {
    if (ownerUserIdRaw) {
      if (!mongoose.Types.ObjectId.isValid(ownerUserIdRaw)) {
        const err = new Error("ownerUserId invalide");
        err.statusCode = 400;
        throw err;
      }
      query.ownerUser = ownerUserIdRaw;
    }

    if (ownerCinRaw) {
      query.$or = [
        ...(query.$or || []),
        { ownerCin: { $regex: ownerCinRaw, $options: "i" } },
        { ownerIdentityNumber: { $regex: ownerCinRaw, $options: "i" } },
      ];
    }

    if (ownerNameRaw) {
      const owners = await User.find({
        role: "OWNER",
        fullname: { $regex: ownerNameRaw, $options: "i" },
      })
        .select("_id")
        .lean();

      const ownerIds = owners.map((u) => u._id);
      if (ownerIds.length === 0) {
        return {
          role,
          ownerUserId: ownerUserIdRaw || null,
          boats: [],
          summary: {
            totalBoats: 0,
            activeBoats: 0,
            pendingSeaAccess: 0,
            approvedSeaAccess: 0,
            rejectedSeaAccess: 0,
          },
          filters,
        };
      }

      query.$or = [
        ...(query.$or || []),
        { ownerUser: { $in: ownerIds } },
        { ownerName: { $regex: ownerNameRaw, $options: "i" } },
      ];
    }
  }

  const boatsRaw = await Boat.find(query)
    .select(
      "_id serialNumber name type ownerUser ownerName ownerCin ownerIdentityNumber ownerPhone status isActive seaAccessStatus createdAt updatedAt"
    )
    .populate("ownerUser", "fullname email identityNumber")
    .sort({ createdAt: -1 })
    .lean();

  const boats = boatsRaw.map((boat) => {
    const seaStatus = String(boat.seaAccessStatus || "NONE").toUpperCase();
    const isActive = boat.isActive === true;
    const canRequestSeaAccess = isActive && seaStatus !== "PENDING";
    const requestBlockReason = !isActive
      ? "Bateau non actif. Validation admin requise."
      : seaStatus === "PENDING"
      ? "Demande deja en attente"
      : null;

    return {
      ...boat,
      ownerUserId: boat.ownerUser?._id ? String(boat.ownerUser._id) : (boat.ownerUser ? String(boat.ownerUser) : null),
      ownerUserName: boat.ownerUser?.fullname || boat.ownerName || "N/A",
      ownerEmail: boat.ownerUser?.email || null,
      ownerCin: boat.ownerIdentityNumber || boat.ownerCin || boat.ownerUser?.identityNumber || null,
      canRequestSeaAccess,
      requestBlockReason,
    };
  });

  const summary = boats.reduce(
    (acc, boat) => {
      if (boat.isActive) acc.activeBoats += 1;
      if (boat.seaAccessStatus === "PENDING") acc.pendingSeaAccess += 1;
      if (boat.seaAccessStatus === "APPROVED") acc.approvedSeaAccess += 1;
      if (boat.seaAccessStatus === "REJECTED") acc.rejectedSeaAccess += 1;
      return acc;
    },
    {
      totalBoats: boats.length,
      activeBoats: 0,
      pendingSeaAccess: 0,
      approvedSeaAccess: 0,
      rejectedSeaAccess: 0,
    }
  );

  return {
    role,
    ownerUserId: filters.ownerUserId,
    boats,
    summary,
    filters,
  };
}

// ============================================
// 🚤 CRÉER UN BATEAU
// ============================================
exports.createBoat = async (req, res) => {
  try {
    debugLog("🚤 [BACKEND] POST /api/boats/create");

    const {
      serialNumber,
      name,
      type,
      ownerName,
      ownerCin,
      ownerPhone,
      specifications,
      status,
      isActive,
    } = req.body;

    debugLog("Données bateau:", req.body);
    debugLog("Fichiers reçus:", req.files?.length || 0);

    // ✅ Validation des champs obligatoires
    if (
      !serialNumber ||
      !name ||
      !type ||
      !ownerName ||
      !ownerCin ||
      !ownerPhone
    ) {
      debugLog("❌ Champs obligatoires manquants");
      return res.status(400).json({
        success: false,
        error: "Tous les champs obligatoires sont requis",
        missing: {
          serialNumber: !serialNumber,
          name: !name,
          type: !type,
          ownerName: !ownerName,
          ownerCin: !ownerCin,
          ownerPhone: !ownerPhone,
        },
      });
    }

    // ✅ Vérifier que le bateau n'existe pas déjà
    const existingBoat = await Boat.findOne({ serialNumber });
    if (existingBoat) {
      debugLog("❌ Bateau avec ce numéro de série existe déjà");
      return res.status(400).json({
        success: false,
        error: "Ce numéro de série existe déjà",
      });
    }

    const parsedSpecifications = normalizeSpecificationsByBoatType(
      type,
      specifications && typeof specifications === "object"
        ? specifications
        : parseSpecificationsFromBody(req.body)
    );

    // ✅ Construire l'objet bateau
    const boatData = {
      serialNumber: serialNumber.toUpperCase().trim(),
      name: name.trim(),
      type,
      ownerName: ownerName.trim(),
      ownerCin: ownerCin.trim(),
      ownerPhone: ownerPhone.trim(),
      status: status || "available",
    };

    // ✅ Ajouter les spécifications si présentes
    if (parsedSpecifications) {
      boatData.specifications = parsedSpecifications;
    }
    // ✅ Créer le bateau
    const boat = new Boat(boatData);

   // ✅ Traiter les fichiers uploadés
    const documentIds = [];
    if (req.files && req.files.length > 0) {
      debugLog("📄 Traitement des fichiers...");

      for (const file of req.files) {
        try {
          debugLog(`📤 Fichier reçu: ${file.originalname}`);
          
          const fileRecord = await fileService.saveBateauFile(
            file,
            boat._id,
            "Carte grise"
          );

          documentIds.push(fileRecord._id);
          debugLog(`✅ Fichier sauvegardé: ${file.originalname} (${fileRecord._id})`);
        } catch (fileError) {
          debugLog(`❌ Erreur sauvegarde fichier: ${fileError.message}`);
          console.error("Erreur fileService:", fileError);
          throw fileError;
        }
      }
    }

    // ✅ Ajouter les documents
    if (documentIds.length > 0) {
      boat.documents = documentIds;
    }

    await boat.save();

    debugLog(`✅ Bateau créé avec succès: ${boat._id}`);
    debugLog(`   Documents: ${boat.documents?.length || 0}`);

    // ✅ Retourner le bateau avec les documents peuplés
    const populatedBoat = await Boat.findById(boat._id).populate("documents");

    res.status(201).json({
      success: true,
      message: "Bateau enregistré avec succès",
      boat: populatedBoat,
    });
  } catch (error) {
    console.error("❌ Erreur création bateau:", error);

    res.status(500).json({
      success: false,
      error: error.message || "Erreur lors de la création du bateau",
      details: error.errors ? Object.keys(error.errors) : undefined,
      stack: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
  }
};

// ============================================
// 📋 RÉCUPÉRER UN BATEAU PAR ID
// ============================================
exports.getBoatById = async (req, res) => {
  try {
    const boat = await Boat.findById(req.params.id).populate("documents");

    if (!boat) {
      return res.status(404).json({
        success: false,
        error: "Bateau non trouvé",
      });
    }

    res.status(200).json({
      success: true,
      boat,
    });
  } catch (error) {
    console.error("❌ Erreur récupération bateau:", error);

    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

// ============================================
// 🔍 RÉCUPÉRER TOUS LES BATEAUX (PAGINATION)
// ============================================
exports.getAllBoats = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 0;
    const size = parseInt(req.query.size) || 10;

    debugLog("👉 Request bateaux:", { page, size });

    if (isNaN(page) || isNaN(size)) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination parameters",
      });
    }

    // Compter le total
    const total = await Boat.countDocuments();
    debugLog("📊 Total bateaux:", total);

    // Récupération avec pagination
    const boatsRaw = await Boat.find()
      .populate("ownerUser", "fullname email identityNumber")
      .populate("documents")
      .skip(page * size)
      .limit(size)
      .sort({ createdAt: -1 });

    const boats = boatsRaw.map((boatDoc) => {
      const boat =
        typeof boatDoc.toObject === "function" ? boatDoc.toObject() : boatDoc;
      return {
        ...boat,
        ownerUserName:
          boat.ownerUser?.fullname || boat.ownerName || "N/A",
        ownerCin:
          boat.ownerIdentityNumber ||
          boat.ownerCin ||
          boat.ownerUser?.identityNumber ||
          null,
      };
    });

    debugLog(`✅ Retrieved ${boats.length} boats`);

    res.status(200).json({
      success: true,
      boats,
      totalPages: Math.ceil(total / size),
      currentPage: page,
      totalItems: total,
    });
  } catch (error) {
    console.error("❌ Error in getAllBoats:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ============================================
// 👤 RÉCUPÉRER LES BATEAUX DU PROPRIÉTAIRE CONNECTÉ
// ============================================
exports.getMyBoats = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const boatsRaw = await Boat.find({ ownerUser: req.user._id })
      .populate("documents")
      .sort({ createdAt: -1 });

    const boats = boatsRaw.map((boatDoc) => {
      const boat = typeof boatDoc.toObject === "function" ? boatDoc.toObject() : boatDoc;
      const seaStatus = String(boat.seaAccessStatus || "NONE").toUpperCase();
      const correctionStatus = String(boat.ownerCorrectionStatus || "NONE").toUpperCase();
      const isActive = boat.isActive === true;
      const canRequestSeaAccess = isActive && seaStatus !== "PENDING";
      const requestBlockReason = !isActive
        ? correctionStatus === "PENDING"
          ? "Demande de clarification en cours. En attente de revue admin."
          : boat.adminDeactivationNote
          ? `Bateau non actif: ${boat.adminDeactivationNote}`
          : "Bateau non actif. Validation admin requise."
        : seaStatus === "PENDING"
        ? "Demande deja en attente"
        : null;
      return {
        ...boat,
        ownerUserName: req.user.fullname || boat.ownerName || "N/A",
        ownerCin: boat.ownerIdentityNumber || boat.ownerCin || req.user.identityNumber || null,
        canRequestSeaAccess,
        requestBlockReason,
      };
    });

    return res.status(200).json({
      success: true,
      boats,
      totalItems: boats.length,
    });
  } catch (error) {
    console.error("❌ Error in getMyBoats:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ============================================
// 👤 AJOUTER UN BATEAU PAR LE PROPRIETAIRE CONNECTE
// ============================================
exports.addBoatForOwner = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    if (String(req.user.role || "").toUpperCase() !== "OWNER") {
      return res.status(403).json({ success: false, message: "Access forbidden" });
    }

    const { serialNumber, name, type, ownerPhone } = req.body || {};
    const resolvedOwnerPhone = String(ownerPhone || req.user.phone || "").trim();
    if (!serialNumber || !name || !type) {
      return res.status(400).json({
        success: false,
        message: "serialNumber, name et type sont requis",
      });
    }
    if (!resolvedOwnerPhone) {
      return res.status(400).json({
        success: false,
        message: "Numero telephone proprietaire requis",
      });
    }

    const existingBoat = await Boat.findOne({ serialNumber: String(serialNumber).toUpperCase().trim() });
    if (existingBoat) {
      return res.status(400).json({
        success: false,
        message: "Ce numero de serie existe deja",
      });
    }

    const identityNumber = req.user.identityNumber || req.body?.ownerCin || "UNKNOWN";
    const existingOwnerBoats = await Boat.countDocuments({ ownerUser: req.user._id });

    const boat = await Boat.create({
      serialNumber: String(serialNumber).toUpperCase().trim(),
      name: String(name).trim(),
      type: String(type).trim(),
      ownerUser: req.user._id,
      ownerName: req.user.fullname || "Owner",
      ownerCin: String(identityNumber).trim(),
      ownerIdentityType: req.user.identityType || "CIN",
      ownerIdentityNumber: String(identityNumber).trim(),
      ownerPhone: resolvedOwnerPhone,
      specifications: normalizeSpecificationsByBoatType(
        type,
        parseSpecificationsFromBody(req.body)
      ),
      status: "unavailable",
      isActive: false,
      seaAccessStatus: "NONE",
    });

    const documentIds = [];
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        const fileRecord = await fileService.saveBateauFile(
          file,
          boat._id,
          "Document bateau proprietaire"
        );
        documentIds.push(fileRecord._id);
      }
    }
    if (documentIds.length > 0) {
      boat.documents = documentIds;
      await boat.save();
    }

    const populatedBoat = await Boat.findById(boat._id).populate("documents");
    debugLog("✅ [AUDIT] OWNER_BOAT_CREATED", {
      ownerUserId: String(req.user._id),
      boatId: String(boat._id),
      serialNumber: boat.serialNumber,
      totalBoatsAfterCreate: existingOwnerBoats + 1,
      createdAt: new Date().toISOString(),
    });

    return res.status(201).json({
      success: true,
      message: "Bateau ajoute. En attente de validation admin avant demande d acces a la mer.",
      boat: populatedBoat,
      ownerBoatCount: existingOwnerBoats + 1,
    });
  } catch (error) {
    console.error("❌ Error in addBoatForOwner:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ============================================
// 📋 AUDIT - FLOTTE PROPRIETAIRE
// ============================================
exports.getOwnerBoatAudit = async (req, res) => {
  try {
    const { role, ownerUserId, boats, summary, filters } = await buildOwnerBoatAuditContext(req);

    debugLog("[AUDIT] OWNER_BOAT_AUDIT_READ", {
      requestedBy: String(req.user._id),
      role,
      ownerUserId,
      filters,
      totalBoats: summary.totalBoats,
      readAt: new Date().toISOString(),
    });

    return res.status(200).json({
      success: true,
      ownerUserId,
      filters,
      summary,
      boats,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    console.error("Error in getOwnerBoatAudit:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ============================================
// AUDIT - EXPORT PDF FLOTTE PROPRIETAIRE
// ============================================
exports.exportOwnerBoatAuditPdf = async (req, res) => {
  try {
    const { ownerUserId, boats, summary } = await buildOwnerBoatAuditContext(req);
    const generatedAt = new Date();
    const ownerRef = ownerUserId ? ownerUserId.slice(-8) : "ALL";

    const filename = `audit_flotte_owner_${ownerRef}_${generatedAt
      .toISOString()
      .slice(0, 10)}.pdf`;

    const doc = pdfReportService.startPdfResponse(res, {
      filename,
      title: "Rapport d'audit flotte proprietaire",
      subtitle: "Suivi des bateaux et statuts d'acces a la mer",
      reference: `OWNER-${ownerRef.toUpperCase()}`,
      generatedAt,
    });

    pdfReportService.drawSectionTitle(doc, "Synthese");
    pdfReportService.drawKeyValueRows(doc, [
      ["Owner User ID", ownerUserId || "ALL / filtre global"],
      ["Total bateaux", summary.totalBoats],
      ["Bateaux actifs", summary.activeBoats],
      ["Acces mer PENDING", summary.pendingSeaAccess],
      ["Acces mer APPROVED", summary.approvedSeaAccess],
      ["Acces mer REJECTED", summary.rejectedSeaAccess],
    ]);

    pdfReportService.drawSectionTitle(doc, "Details par bateau");
    if (!boats.length) {
      doc.font("Helvetica").fontSize(10).fillColor("#3D4F63").text("Aucun bateau trouve pour ce proprietaire.");
    } else {
      const rows = boats.map((boat) => ({
        name: boat.name || "N/A",
        ownerUserName: boat.ownerUserName || boat.ownerName || "N/A",
        ownerCin: boat.ownerCin || "N/A",
        serialNumber: boat.serialNumber || "N/A",
        type: boat.type || "N/A",
        isActive: boat.isActive ? "ACTIVE" : "INACTIVE",
        seaAccessStatus: boat.seaAccessStatus || "NONE",
        createdAt: boat.createdAt ? new Date(boat.createdAt).toLocaleString("fr-FR") : "N/A",
      }));

      pdfReportService.drawTable(doc, {
        columns: [
          { key: "name", label: "Bateau", width: 2.4, maxChars: 26 },
          { key: "ownerUserName", label: "Owner", width: 2.0, maxChars: 18 },
          { key: "ownerCin", label: "CIN/PASS", width: 1.6, maxChars: 14 },
          { key: "serialNumber", label: "Serial", width: 1.6, maxChars: 14 },
          { key: "type", label: "Type", width: 1.4, maxChars: 14 },
          { key: "isActive", label: "Actif", width: 1.1, maxChars: 9 },
          { key: "seaAccessStatus", label: "Acces mer", width: 1.5, maxChars: 12 },
          { key: "createdAt", label: "Cree le", width: 1.9, maxChars: 18 },
        ],
        rows,
      });
    }

    doc.end();
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    console.error("Error in exportOwnerBoatAuditPdf:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};
// ============================================
// PROPRIETAIRE - DEMANDER L'ACCES A LA MER
// ============================================
exports.requestSeaAccess = async (req, res) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: "Unauthorized" });
    if (String(req.user.role || "").toUpperCase() !== "OWNER") {
      return res.status(403).json({ success: false, message: "Access forbidden" });
    }

    const boat = await Boat.findOne({
      _id: req.params.id,
      ownerUser: req.user._id,
    });
    if (!boat) {
      return res.status(404).json({ success: false, message: "Bateau non trouve" });
    }

    if (!boat.isActive) {
      return res.status(400).json({
        success: false,
        message: "Bateau non actif. Validation admin requise.",
      });
    }

    if (boat.seaAccessStatus === "PENDING") {
      return res.status(409).json({
        success: false,
        message: "Demande deja en attente",
      });
    }

    const departurePort = String(req.body?.departurePort || "").trim();
    const departureTimeRaw = req.body?.departureTime;
    const passengerCount = Number(req.body?.passengerCount);
    const estimatedDays = Number(req.body?.estimatedDaysAtSea);

    if (!departurePort) {
      return res.status(400).json({
        success: false,
        message: "Port de depart requis",
      });
    }
    const departureTime = departureTimeRaw ? new Date(departureTimeRaw) : null;
    if (!departureTime || Number.isNaN(departureTime.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Heure de depart invalide",
      });
    }
    if (!Number.isFinite(passengerCount) || passengerCount < 0) {
      return res.status(400).json({
        success: false,
        message: "Nombre de personnes invalide",
      });
    }
    if (!Number.isFinite(estimatedDays) || estimatedDays <= 0) {
      return res.status(400).json({
        success: false,
        message: "Nombre de jours estime invalide",
      });
    }

    boat.seaAccessStatus = "PENDING";
    boat.seaAccessRequestedAt = new Date();
    boat.seaAccessReviewedAt = null;
    boat.seaAccessReviewedBy = null;
    boat.seaAccessNote = req.body?.note ? String(req.body.note).trim() : null;
    boat.seaAccessDeparturePort = departurePort;
    boat.seaAccessDepartureTime = departureTime;
    boat.seaAccessPassengerCount = passengerCount;
    boat.seaAccessEstimatedDays = estimatedDays;
    boat.seaAccessPermitGeneratedAt = null;
    await boat.save();

    return res.status(200).json({
      success: true,
      message: "Demande d acces a la mer envoyee a la police maritime",
      boat,
    });
  } catch (error) {
    console.error("❌ Error in requestSeaAccess:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ============================================
// PROPRIETAIRE - DEMANDE CLARIFICATION/CORRECTION BATEAU
// ============================================
exports.requestBoatCorrectionForOwner = async (req, res) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: "Unauthorized" });
    if (String(req.user.role || "").toUpperCase() !== "OWNER") {
      return res.status(403).json({ success: false, message: "Access forbidden" });
    }

    const boat = await Boat.findOne({
      _id: req.params.id,
      ownerUser: req.user._id,
    });
    if (!boat) {
      return res.status(404).json({ success: false, message: "Bateau non trouve" });
    }

    const note = normalizeReviewNote(req.body?.note);
    if (!note) {
      return res.status(400).json({
        success: false,
        message: "Note de clarification requise",
      });
    }

    const { updates, touchedFields } = parseOwnerCorrectionUpdates(req.body, boat);
    if (Object.keys(updates).length > 0) {
      Object.assign(boat, updates);
    }

    boat.ownerCorrectionStatus = "PENDING";
    boat.ownerCorrectionNote = note;
    boat.ownerCorrectionRequestedAt = new Date();
    boat.ownerCorrectionResolvedAt = null;
    boat.ownerCorrectionUpdatedFields = touchedFields;
    boat.status = "unavailable";
    boat.isActive = false;
    await boat.save();

    let socketEmitted = false;
    try {
      const io = getIO();
      const payload = {
        boatId: String(boat._id),
        ownerUserId: String(req.user._id),
        ownerName: req.user.fullname || null,
        boatName: boat.name || null,
        serialNumber: boat.serialNumber || null,
        note,
        touchedFields,
        requestedAt: boat.ownerCorrectionRequestedAt.toISOString(),
      };
      io.to("ROLE_ADMIN").emit("OWNER_BOAT_CORRECTION_REQUESTED", payload);
      io.to("ROLE_AGENT").emit("OWNER_BOAT_CORRECTION_REQUESTED", payload);
      socketEmitted = true;
    } catch (_) {
      socketEmitted = false;
    }

    return res.status(200).json({
      success: true,
      message: "Demande de clarification envoyee. En attente de revue admin.",
      boat,
      socketEmitted,
    });
  } catch (error) {
    console.error("❌ Error in requestBoatCorrectionForOwner:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ============================================
// 📄 PROPRIETAIRE - GENERER PDF AUTORISATION ACCES MER
// ============================================
exports.generateSeaAccessPermitPdf = async (req, res) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: "Unauthorized" });

    const boat = await Boat.findById(req.params.id).populate("ownerUser", "fullname email");
    if (!boat) {
      return res.status(404).json({ success: false, message: "Bateau non trouve" });
    }

    const role = String(req.user.role || "").toUpperCase();
    const isAdmin = ["ADMIN", "AGENT"].includes(role);
    const isOwner = role === "OWNER" && String(boat.ownerUser?._id || boat.ownerUser) === String(req.user._id);
    if (!isAdmin && !isOwner) {
      return res.status(403).json({ success: false, message: "Access forbidden" });
    }

    if (boat.seaAccessStatus !== "APPROVED") {
      return res.status(400).json({
        success: false,
        message: "Autorisation non approuvee par l administration",
      });
    }

    const now = new Date();
    const permitNumber = `MI-SEA-${boat._id.toString().slice(-6).toUpperCase()}-${now.getFullYear()}`;

    const doc = pdfReportService.startPdfResponse(res, {
      filename: `autorisation_acces_mer_${boat.serialNumber}.pdf`,
      title: "Autorisation d'acces a la mer",
      subtitle: "Direction Generale de la Garde Maritime",
      reference: permitNumber,
      generatedAt: now,
    });

    pdfReportService.drawSectionTitle(doc, "Informations proprietaire");
    pdfReportService.drawKeyValueRows(doc, [
      ["Nom", boat.ownerName || boat.ownerUser?.fullname || "N/A"],
      ["Contact", boat.ownerPhone || "N/A"],
      ["Email", boat.ownerUser?.email || "N/A"],
    ]);

    pdfReportService.drawSectionTitle(doc, "Informations bateau");
    pdfReportService.drawKeyValueRows(doc, [
      ["Nom bateau", boat.name],
      ["Numero de serie", boat.serialNumber],
      ["Type", boat.type],
    ]);

    pdfReportService.drawSectionTitle(doc, "Informations de sortie autorisee");
    pdfReportService.drawKeyValueRows(doc, [
      ["Port de depart", boat.seaAccessDeparturePort || "N/A"],
      [
        "Heure de depart",
        boat.seaAccessDepartureTime
          ? new Date(boat.seaAccessDepartureTime).toLocaleString("fr-FR")
          : "N/A",
      ],
      ["Nombre de personnes", boat.seaAccessPassengerCount ?? "N/A"],
      ["Nombre de jours estime", boat.seaAccessEstimatedDays ?? "N/A"],
      ["Note administrative", boat.seaAccessNote || "N/A"],
    ]);

    doc.moveDown(0.5);
    doc
      .font("Helvetica")
      .fontSize(10)
      .fillColor("#3D4F63")
      .text(
        "Cette autorisation est delivree sous reserve du respect des lois maritimes en vigueur et des consignes de securite.",
        { align: "justify" }
      );

    doc.moveDown(1.4);
    doc.fillColor("#1F2D3D").text("Signature et cachet (electronique)", { align: "right" });
    doc.text("Direction Generale de la Garde Maritime", { align: "right" });
    doc.text("Ministere de l'Interieur", { align: "right" });

    doc.end();

    boat.seaAccessPermitGeneratedAt = now;
    await boat.save();
  } catch (error) {
    console.error("❌ Error in generateSeaAccessPermitPdf:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ============================================
// 🛂 ADMIN/AGENT - LISTE DEMANDES ACCES MER
// ============================================
exports.getPendingSeaAccessRequests = async (req, res) => {
  try {
    const requestedStatus = String(req.query?.status || "PENDING").trim().toUpperCase();
    const allowedStatuses = ["PENDING", "APPROVED", "REJECTED"];
    if (!allowedStatuses.includes(requestedStatus)) {
      return res.status(400).json({
        success: false,
        message: "status invalide",
      });
    }

    const boats = await Boat.find({ seaAccessStatus: requestedStatus })
      .populate("ownerUser", "fullname email role phone")
      .populate("documents")
      .sort({ seaAccessRequestedAt: -1 });

    return res.status(200).json({
      success: true,
      boats,
      totalItems: boats.length,
    });
  } catch (error) {
    console.error("❌ Error in getPendingSeaAccessRequests:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ============================================
// 🛂 ADMIN/AGENT - REVIEW DEMANDE ACCES MER
// ============================================
exports.reviewSeaAccessRequest = async (req, res) => {
  try {
    const decision = String(req.body?.decision || "").trim().toUpperCase();
    if (!["APPROVED", "REJECTED"].includes(decision)) {
      return res.status(400).json({
        success: false,
        message: "Decision invalide",
      });
    }

    const boat = await Boat.findById(req.params.id);
    if (!boat) {
      return res.status(404).json({ success: false, message: "Bateau non trouve" });
    }

    if (boat.seaAccessStatus !== "PENDING") {
      return res.status(400).json({
        success: false,
        message: "Aucune demande en attente pour ce bateau",
      });
    }

    boat.seaAccessStatus = decision;
    boat.seaAccessReviewedAt = new Date();
    boat.seaAccessReviewedBy = req.user?._id || null;
    boat.seaAccessNote = req.body?.note ? String(req.body.note).trim() : boat.seaAccessNote;
    boat.status = decision === "APPROVED" ? "available" : "unavailable";
    if (decision === "REJECTED") {
      boat.seaAccessPermitGeneratedAt = null;
    }
    await boat.save();

    return res.status(200).json({
      success: true,
      message:
        decision === "APPROVED"
          ? "Acces a la mer approuve"
          : "Acces a la mer rejete",
      boat,
    });
  } catch (error) {
    console.error("❌ Error in reviewSeaAccessRequest:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ============================================
// 🔍 RECHERCHER BATEAUX
// ============================================
exports.searchBoats = async (req, res) => {
  try {
    let {
      name,
      ownerName,
      ownerCin,
      type,
      serialNumber,
      page = 0,
      size = 10,
      sortBy = "createdAt",
      sortOrder = "desc",
    } = req.query;

    page = parseInt(page);
    size = parseInt(size);

    if (isNaN(page) || isNaN(size)) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination parameters",
      });
    }

    // Construction de la query MongoDB
    const andConditions = [];
    if (name) andConditions.push({ name: { $regex: name, $options: "i" } });
    if (type) andConditions.push({ type });
    if (serialNumber) {
      andConditions.push({
        serialNumber: { $regex: serialNumber, $options: "i" },
      });
    }
    if (ownerCin) {
      andConditions.push({
        $or: [
          { ownerCin: { $regex: ownerCin, $options: "i" } },
          { ownerIdentityNumber: { $regex: ownerCin, $options: "i" } },
        ],
      });
    }
    if (ownerName) {
      const owners = await User.find({
        role: "OWNER",
        fullname: { $regex: ownerName, $options: "i" },
      })
        .select("_id")
        .lean();
      const ownerIds = owners.map((u) => u._id);
      const ownerNameOr = [{ ownerName: { $regex: ownerName, $options: "i" } }];
      if (ownerIds.length) {
        ownerNameOr.push({ ownerUser: { $in: ownerIds } });
      }
      andConditions.push({ $or: ownerNameOr });
    }
    const query = andConditions.length ? { $and: andConditions } : {};

    debugLog("🔍 Search query:", query);

    // Récupération des bateaux
    const total = await Boat.countDocuments(query);
    const boatsRaw = await Boat.find(query)
      .populate("ownerUser", "fullname email identityNumber")
      .populate("documents")
      .skip(page * size)
      .limit(size)
      .sort({ [sortBy]: sortOrder === "asc" ? 1 : -1 });

    const boats = boatsRaw.map((boatDoc) => {
      const boat =
        typeof boatDoc.toObject === "function" ? boatDoc.toObject() : boatDoc;
      return {
        ...boat,
        ownerUserName:
          boat.ownerUser?.fullname || boat.ownerName || "N/A",
        ownerCin:
          boat.ownerIdentityNumber ||
          boat.ownerCin ||
          boat.ownerUser?.identityNumber ||
          null,
      };
    });

    res.status(200).json({
      success: true,
      boats,
      totalPages: Math.ceil(total / size),
      currentPage: page,
      totalItems: total,
    });
  } catch (error) {
    console.error("❌ Error in searchBoats:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ============================================
// ✏️ METTRE À JOUR UN BATEAU
// ============================================
exports.updateBoat = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    debugLog(`✏️ Mise à jour bateau: ${id}`);
    debugLog("Données:", updateData);

    const boat = await Boat.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    }).populate("documents");

    if (!boat) {
      return res.status(404).json({
        success: false,
        error: "Bateau non trouvé",
      });
    }

    debugLog(`✅ Bateau mis à jour: ${boat._id}`);

    res.status(200).json({
      success: true,
      message: "Bateau mis à jour avec succès",
      boat,
    });
  } catch (error) {
    console.error("❌ Erreur mise à jour bateau:", error);

    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

// ============================================
// 🗑️ SUPPRIMER UN BATEAU
// ============================================
exports.deleteBoat = async (req, res) => {
  try {
    const { id } = req.params;

    debugLog(`🗑️ Suppression bateau: ${id}`);

    const boat = await Boat.findByIdAndDelete(id);

    if (!boat) {
      return res.status(404).json({
        success: false,
        error: "Bateau non trouvé",
      });
    }

    // ✅ Supprimer les documents associés
    if (boat.documents && boat.documents.length > 0) {
      for (const docId of boat.documents) {
        try {
          await fileService.deleteFile(docId);
        } catch (error) {
          debugLog(`⚠️ Erreur suppression document ${docId}: ${error.message}`);
        }
      }
    }

    debugLog(`✅ Bateau supprimé: ${boat._id}`);

    res.status(200).json({
      success: true,
      message: "Bateau supprimé avec succès",
    });
  } catch (error) {
    console.error("❌ Erreur suppression bateau:", error);

    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

// ============================================
// 🔍 RECHERCHER PAR NUMÉRO DE SÉRIE
// ============================================
exports.getBoatBySerialNumber = async (req, res) => {
  try {
    const { serialNumber } = req.params;

    const boat = await Boat.findOne({
      serialNumber: serialNumber.toUpperCase(),
    }).populate("documents");

    if (!boat) {
      return res.status(404).json({
        success: false,
        error: "Bateau non trouvé",
      });
    }

    res.status(200).json({
      success: true,
      boat,
    });
  } catch (error) {
    console.error("❌ Erreur recherche bateau:", error);

    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

// ============================================
// 📊 COMPTER LES BATEAUX
// ============================================
exports.countBoats = async (req, res) => {
  try {
    const count = await Boat.countDocuments();
    res.status(200).json({
      success: true,
      count,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ============================================
// 📄 RÉCUPÉRER LES FICHIERS DU BATEAU
// ============================================
exports.getBoatFiles = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id)
      return res.status(400).json({
        success: false,
        message: "Boat ID is required",
      });

    const boat = await Boat.findById(id).populate("documents");
    if (!boat)
      return res.status(404).json({
        success: false,
        message: "Boat not found",
      });

    return res.status(200).json({
      success: true,
      uploadedFiles: fileService.formatFilesForClient(boat.documents || [], req),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ============================================
// ✅ ACTIVER UN BATEAU (Agent approval)
// ============================================
exports.setBoatActive = async (req, res) => {
  try {
    const idBateau = req.body?.idBateau || req.params?.id;
    const reviewNote = normalizeReviewNote(req.body?.note);

    debugLog("Activation bateau", {
      idBateau,
      changedBy: req.user?._id || null,
    });

    if (!idBateau) {
      return res.status(400).json({
        success: false,
        message: "idBateau is required",
      });
    }

    const boat = await Boat.findById(idBateau);
    if (!boat)
      return res.status(404).json({
        success: false,
        message: "Boat not found",
      });

    boat.isActive = true;
    boat.status = "available";
    boat.adminDeactivationNote = null;
    boat.deactivatedAt = null;
    boat.deactivatedBy = null;
    boat.ownerCorrectionStatus = "RESOLVED";
    boat.ownerCorrectionResolvedAt = new Date();
    await boat.save();

    const notifyResult = await notifyOwnerBoatStatusChange({
      boat,
      isActive: true,
      note: reviewNote || "Bateau reactive par administration",
      changedBy: req.user?._id || null,
    });

    return res.status(200).json({
      success: true,
      message: "Boat approved successfully",
      boat,
      ownerNotification: notifyResult,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};
exports.setBoatInactive = async (req, res) => {
  try {
    const idBateau = req.body?.idBateau || req.params?.id;
    const reviewNote = normalizeReviewNote(req.body?.note);

    debugLog("Desactivation bateau", {
      idBateau,
      note: reviewNote,
      changedBy: req.user?._id || null,
    });

    if (!idBateau) {
      return res.status(400).json({
        success: false,
        message: "idBateau is required",
      });
    }

    if (!reviewNote) {
      return res.status(400).json({
        success: false,
        message: "Motif de desactivation requis",
      });
    }

    const boat = await Boat.findById(idBateau);
    if (!boat)
      return res.status(404).json({
        success: false,
        message: "Boat not found",
      });

    boat.isActive = false;
    boat.status = "unavailable";
    boat.adminDeactivationNote = reviewNote;
    boat.deactivatedAt = new Date();
    boat.deactivatedBy = req.user?._id || null;
    boat.ownerCorrectionStatus = "NONE";
    boat.ownerCorrectionNote = null;
    boat.ownerCorrectionRequestedAt = null;
    boat.ownerCorrectionResolvedAt = null;
    boat.ownerCorrectionUpdatedFields = [];
    await boat.save();

    const notifyResult = await notifyOwnerBoatStatusChange({
      boat,
      isActive: false,
      note: reviewNote,
      changedBy: req.user?._id || null,
    });

    return res.status(200).json({
      success: true,
      message: "Boat deactivated successfully",
      boat,
      ownerNotification: notifyResult,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};
// ============================================
// 🔴 BATEAUX NON DISPONIBLES
// ============================================
exports.getUnavailableBoats = async (req, res) => {
  try {
    const boats = await Boat.find({ status: "unavailable" }).populate(
      "documents"
    );
    res.status(200).json({
      success: true,
      count: boats.length,
      boats,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};





