const Urgence = require("./urgence");
const Zone = require("../zone/zoneSchema");
const UrgenceEvents = require("../../events/urgence.events");
const Position = require("../position/position");
const User = require("../../models/Users/user");
const PatrolTrackPoint = require("../patrol_tracking/patrolTrackPoint.model");
const { pointInPolygon } = require("../../utils/geo");
const NotificationService = require("../notification/notification.service");
const Trip = require("../trip/tripSchema");
const fileService = require("../../services/fileService");

class UrgenceService {
  async createUrgence(data) {
    const position = await Position.create({
      latitude: data.latitude,
      longitude: data.longitude,
      description: data.description || "",
    });

    let linkedTripId = null;
    if (data.tripId) {
      const trip = await Trip.findById(data.tripId).lean();
      if (trip && trip.status === "ACTIVE") {
        linkedTripId = trip._id;
      }
    }

    const urgence = await Urgence.create({
      type: data.type,
      num_tel: data.num_tel,
      status: "NEW",
      position: position._id,
      trip: linkedTripId,
    });

    await this.assignZoneByPosition(urgence._id);

    const populatedUrgence = await Urgence.findById(urgence._id)
      .populate("position")
      .populate("assignedInspector", "fullname email role");

    await NotificationService.create({
      title: "Nouvelle urgence",
      type: "NEW",
      urgence: urgence._id,
    });

    if (UrgenceEvents?.create) {
      await UrgenceEvents.create(populatedUrgence);
    }

    return populatedUrgence;
  }

  async assignZoneByPosition(urgenceId) {
    const urgence = await Urgence.findById(urgenceId).populate("position");
    if (!urgence || !urgence.position) throw new Error("Urgence or position not found");

    const { latitude, longitude } = urgence.position;
    const zones = await Zone.find({});
    let assignedZone = "Unknown";

    for (const zone of zones) {
      const polygon = zone.geometry.coordinates[0];
      if (pointInPolygon([longitude, latitude], polygon)) {
        assignedZone = zone.name;
        break;
      }
    }

    urgence.zone = assignedZone;
    await urgence.save();
    return urgence;
  }

  async getAllUrgences() {
    return Urgence.find({ isDeleted: false })
      .populate("position")
      .populate("assignedInspector", "fullname email role");
  }

  async getUrgenceById(id) {
    return Urgence.findById(id)
      .populate("position")
      .populate("assignedInspector", "fullname email role");
  }

  async updateUrgence(id) {
    const urgence = await Urgence.findById(id);
    if (!urgence) throw new Error("Urgence not found");

    urgence.status = "IN_PROGRESS";
    urgence.updatedAt = new Date();
    await urgence.save();

    const populatedUrgence = await Urgence.findById(urgence._id)
      .populate("position")
      .populate("assignedInspector", "fullname email role");

    await NotificationService.updateType(populatedUrgence._id, "UPDATED");

    if (UrgenceEvents?.update) {
      await UrgenceEvents.update(populatedUrgence);
    }
    return populatedUrgence;
  }

  async completeUrgence(id) {
    const urgence = await Urgence.findById(id);
    if (!urgence) throw new Error("Urgence not found");

    urgence.status = "COMPLETED";
    urgence.completedAt = new Date();
    await urgence.save();

    const populatedUrgence = await Urgence.findById(urgence._id)
      .populate("position")
      .populate("assignedInspector", "fullname email role");

    await NotificationService.updateType(populatedUrgence._id, "COMPLETED");

    if (UrgenceEvents?.complete) {
      await UrgenceEvents.complete(populatedUrgence);
    }
    return populatedUrgence;
  }

  async paginate(query) {
    const { page = 1, limit = 10, status, type, sort = "desc" } = query;

    const filters = { isDeleted: false };
    if (status) filters.status = status;
    if (type) filters.type = type;

    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      Urgence.find(filters)
        .populate("position")
        .populate("assignedInspector", "fullname email role")
        .sort({ createdAt: sort === "asc" ? 1 : -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Urgence.countDocuments(filters),
    ]);

    return {
      data,
      page: Number(page),
      totalPages: Math.ceil(total / limit),
      total,
    };
  }

  async getAllForExport(query = {}) {
    const filters = { isDeleted: false };
    if (query.status) filters.status = query.status;
    if (query.type) filters.type = query.type;

    return Urgence.find(filters)
      .populate("position")
      .populate("assignedInspector", "fullname email role")
      .sort({ createdAt: -1 })
      .lean();
  }

  async softDeleteUrgence(id) {
    return Urgence.findByIdAndUpdate(
      id,
      { isDeleted: true, deletedAt: new Date() },
      { new: true }
    );
  }

  async validateAndArchiveCompletedUrgence({
    urgenceId,
    adminValidationNote,
  }) {
    const urgence = await Urgence.findById(urgenceId);
    if (!urgence) {
      throw new Error("Urgence non trouvee");
    }
    if (urgence.status !== "SEMI_VALIDATED") {
      throw new Error("Seules les urgences semi validees peuvent etre archivees");
    }
    if (urgence.isDeleted) {
      throw new Error("Urgence deja archivee");
    }

    urgence.isDeleted = true;
    urgence.deletedAt = new Date();
    urgence.status = "COMPLETED";
    urgence.adminValidatedAt = new Date();
    urgence.adminValidationNote =
      adminValidationNote && String(adminValidationNote).trim()
        ? String(adminValidationNote).trim()
        : null;

    // Keep a minimal audit snapshot to recover the patrol trajectory
    // even after field anonymization.
    urgence.auditInspector = urgence.assignedInspector || urgence.auditInspector || null;
    urgence.auditAssignedAt = urgence.assignedAt || urgence.auditAssignedAt || null;
    urgence.auditCompletedAt = urgence.completedAt || urgence.auditCompletedAt || null;

    // Anonymisation post-validation admin: on conserve la position
    // pour la heatmap, mais on purge les donnees sensibles/metier.
    urgence.num_tel = "00000000";
    urgence.assignedInspector = null;
    urgence.assignedAt = null;
    urgence.boatSize = null;
    urgence.numberOfPeople = null;
    urgence.description = null;
    urgence.attachments = [];

    await urgence.save();

    const populated = await Urgence.findById(urgence._id)
      .populate("position")
      .populate("assignedInspector", "fullname email role");

    await NotificationService.updateType(populated._id, "COMPLETED");

    if (UrgenceEvents?.complete) {
      await UrgenceEvents.complete(populated);
    }

    return populated;
  }

  async getUrgencePatrolTrack(urgenceId) {
    const urgence = await Urgence.findById(urgenceId)
      .populate("position")
      .populate("attachments")
      .lean();

    if (!urgence) {
      throw new Error("Urgence non trouvee");
    }

    const inspectorId =
      urgence.assignedInspector ||
      urgence.auditInspector ||
      null;

    const startTime =
      urgence.assignedAt ||
      urgence.auditAssignedAt ||
      urgence.createdAt;

    const endTime =
      urgence.completedAt ||
      urgence.auditCompletedAt ||
      urgence.updatedAt ||
      new Date();

    if (!inspectorId) {
      return {
        urgence,
        points: [],
        meta: {
          count: 0,
          startTime,
          endTime,
          inspectorId: null,
        },
      };
    }

    const points = await PatrolTrackPoint.find({
      user: inspectorId,
      deviceTime: {
        $gte: new Date(startTime),
        $lte: new Date(endTime),
      },
    })
      .sort({ deviceTime: 1 })
      .select("latitude longitude deviceTime speed accuracy source")
      .lean();

    return {
      urgence,
      points: points.map((p) => ({
        lat: p.latitude,
        lng: p.longitude,
        deviceTime: p.deviceTime,
        speed: p.speed ?? null,
        accuracy: p.accuracy ?? null,
        source: p.source,
      })),
      meta: {
        count: points.length,
        startTime,
        endTime,
        inspectorId: String(inspectorId),
      },
    };
  }

  async submitAssignedReport({
    urgenceId,
    inspectorUserId,
    reportNote,
    files = [],
  }) {
    const urgence = await Urgence.findOne({
      _id: urgenceId,
      assignedInspector: inspectorUserId,
      isDeleted: false,
    });

    if (!urgence) {
      throw new Error("Urgence non assigneee a cet inspecteur");
    }
    if (!["IN_PROGRESS", "SEMI_VALIDATED"].includes(urgence.status)) {
      throw new Error("Rapport impossible: urgence non en cours de traitement");
    }

    const cleanNote = String(reportNote || "").trim();
    if (!cleanNote) {
      throw new Error("La note de validation inspecteur est obligatoire");
    }
    if (Array.isArray(files) && files.length > 5) {
      throw new Error("Maximum 5 fichiers par rapport inspecteur");
    }

    const attachmentIds = Array.isArray(urgence.attachments)
      ? urgence.attachments.map((id) => String(id))
      : [];

    for (const file of files || []) {
      const fileRecord = await fileService.saveUrgenceFile(
        file,
        urgenceId,
        "Rapport inspecteur"
      );
      attachmentIds.push(String(fileRecord._id));
    }

    urgence.description = cleanNote;
    urgence.status = "SEMI_VALIDATED";
    urgence.completedAt = urgence.completedAt || new Date();
    urgence.attachments = [...new Set(attachmentIds)];
    await urgence.save();

    const populated = await Urgence.findById(urgence._id)
      .populate("position")
      .populate("assignedInspector", "fullname email role")
      .populate("attachments");

    await NotificationService.updateType(populated._id, "UPDATED");

    if (UrgenceEvents?.update) {
      await UrgenceEvents.update(populated);
    }

    return populated;
  }

  async addEmergencyInformation(id, data) {
    const updateData = {
      boatSize: data.boatSize,
      numberOfPeople: data.numberOfPeople,
      description: data.description,
    };

    if (data.attachments && data.attachments.length > 0) {
      updateData.attachments = data.attachments;
    }

    return Urgence.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    )
      .populate("attachments")
      .populate("position")
      .populate("assignedInspector", "fullname email role");
  }

  async getUrgenceWithFiles(id) {
    const urgence = await Urgence.findById(id)
      .populate("attachments")
      .populate("position")
      .populate("assignedInspector", "fullname email role");

    if (!urgence) {
      throw new Error("Urgence non trouvee");
    }

    return urgence;
  }

  async removeAttachment(urgenceId, fileId) {
    return Urgence.findByIdAndUpdate(
      urgenceId,
      { $pull: { attachments: fileId } },
      { new: true }
    )
      .populate("attachments")
      .populate("position")
      .populate("assignedInspector", "fullname email role");
  }

  async assignInspector(urgenceId, inspectorId) {
    const inspector = await User.findOne({ _id: inspectorId, role: "INSPECTOR" });
    if (!inspector) {
      throw new Error("Inspecteur non trouve");
    }

    const existing = await Urgence.findById(urgenceId);
    if (!existing) {
      throw new Error("Urgence non trouvee");
    }
    if (existing.isDeleted || existing.status === "COMPLETED") {
      throw new Error("Affectation impossible: urgence deja archivee");
    }
    if (existing.status === "SEMI_VALIDATED") {
      throw new Error("Affectation impossible: urgence en attente de validation admin");
    }

    const urgence = await Urgence.findByIdAndUpdate(
      urgenceId,
      {
        $set: {
          assignedInspector: inspector._id,
          assignedAt: new Date(),
        },
      },
      { new: true }
    )
      .populate("position")
      .populate("assignedInspector", "fullname email role");

    console.log("[mobile][assignInspector]", {
      urgenceId: String(urgence._id),
      assignedInspector: urgence?.assignedInspector?._id
        ? String(urgence.assignedInspector._id)
        : null,
      status: urgence.status,
    });

    await NotificationService.updateType(urgence._id, "UPDATED");

    if (UrgenceEvents?.update) {
      await UrgenceEvents.update(urgence);
    }

    return urgence;
  }

  async getActiveAssignedForInspector(inspectorUserId) {
    const urgence = await Urgence.findOne({
      isDeleted: false,
      assignedInspector: inspectorUserId,
      assignedAt: { $ne: null },
      status: { $in: ["NEW", "IN_PROGRESS"] },
    })
      .sort({ createdAt: -1 })
      .populate("position")
      .populate("assignedInspector", "fullname email role");

    console.log("[mobile][getActiveAssignedForInspector]", {
      inspectorUserId: String(inspectorUserId),
      foundUrgenceId: urgence ? String(urgence._id) : null,
      foundStatus: urgence ? urgence.status : null,
      foundAssignedInspector: urgence?.assignedInspector?._id
        ? String(urgence.assignedInspector._id)
        : null,
    });

    return urgence;
  }

  async updateAssignedStatus({ urgenceId, inspectorUserId, status, reportNote }) {
    const urgence = await Urgence.findOne({
      _id: urgenceId,
      assignedInspector: inspectorUserId,
      isDeleted: false,
    });

    if (!urgence) {
      throw new Error("Urgence non assigneee a cet inspecteur");
    }

    const allowed = ["IN_PROGRESS", "SEMI_VALIDATED"];
    if (!allowed.includes(status)) {
      throw new Error("Statut invalide");
    }

    if (status === "IN_PROGRESS" && !["NEW", "IN_PROGRESS"].includes(urgence.status)) {
      throw new Error("Transition invalide vers IN_PROGRESS");
    }
    if (status === "SEMI_VALIDATED" && !["IN_PROGRESS", "SEMI_VALIDATED"].includes(urgence.status)) {
      throw new Error("Transition invalide vers SEMI_VALIDATED");
    }

    const cleanReportNote =
      reportNote && String(reportNote).trim()
        ? String(reportNote).trim()
        : "";

    if (status === "SEMI_VALIDATED" && !cleanReportNote && !String(urgence.description || "").trim()) {
      throw new Error("La note inspecteur est obligatoire pour SEMI_VALIDATED");
    }

    urgence.status = status;
    if (cleanReportNote) {
      urgence.description = cleanReportNote;
    }
    if (status === "SEMI_VALIDATED") {
      urgence.completedAt = new Date();
    }

    await urgence.save();

    const populated = await Urgence.findById(urgence._id)
      .populate("position")
      .populate("assignedInspector", "fullname email role");

    await NotificationService.updateType(populated._id, "UPDATED");

    if (status === "IN_PROGRESS" && UrgenceEvents?.update) {
      await UrgenceEvents.update(populated);
    } else if (status === "SEMI_VALIDATED" && UrgenceEvents?.update) {
      await UrgenceEvents.update(populated);
    }

    return populated;
  }

  async declineAssignedUrgence({ urgenceId, inspectorUserId }) {
    const urgence = await Urgence.findOne({
      _id: urgenceId,
      assignedInspector: inspectorUserId,
      isDeleted: false,
    });

    if (!urgence) {
      throw new Error("Urgence non assigneee a cet inspecteur");
    }
    if (urgence.status !== "NEW") {
      throw new Error("Refus impossible apres demarrage du traitement");
    }

    urgence.assignedInspector = null;
    urgence.assignedAt = null;
    urgence.status = "NEW";
    await urgence.save();

    const populated = await Urgence.findById(urgence._id)
      .populate("position")
      .populate("assignedInspector", "fullname email role");

    await NotificationService.updateType(populated._id, "UPDATED");

    if (UrgenceEvents?.update) {
      await UrgenceEvents.update(populated);
    }

    return populated;
  }
}

module.exports = new UrgenceService();

