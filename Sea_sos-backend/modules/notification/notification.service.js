const Notification = require("./notification.model");
const OPERATION_ROLES = new Set(["ADMIN", "AGENT", "INSPECTOR"]);

class NotificationService {
  _normalizeId(value) {
    if (!value) return null;
    if (typeof value === "string") return value;
    return value._id || value.id || value;
  }

  _normalizeRole(value) {
    return String(value || "").trim().toUpperCase();
  }

  _buildReadScopeForUser(user) {
    if (!user) return { category: "URGENCE" };

    const role = this._normalizeRole(user.role);
    const userId = this._normalizeId(user._id);

    if (role === "OWNER") {
      return {
        category: { $in: ["OWNER_POSITION_REQUEST", "OWNER_BOAT_STATUS"] },
        recipientUser: userId,
      };
    }

    if (OPERATION_ROLES.has(role)) {
      return { category: "URGENCE" };
    }

    return { _id: null };
  }

  async _cleanupUrgenceDuplicates({ urgenceId = null } = {}) {
    const match = { category: "URGENCE", urgence: { $ne: null } };
    if (urgenceId) {
      match.urgence = this._normalizeId(urgenceId);
    }

    const duplicates = await Notification.aggregate([
      { $match: match },
      { $sort: { updatedAt: -1, createdAt: -1 } },
      {
        $group: {
          _id: "$urgence",
          ids: { $push: "$_id" },
          count: { $sum: 1 },
        },
      },
      { $match: { count: { $gt: 1 } } },
    ]);

    const staleIds = duplicates.flatMap((group) => group.ids.slice(1));
    if (staleIds.length === 0) return 0;

    const res = await Notification.deleteMany({ _id: { $in: staleIds } });
    return res.deletedCount || 0;
  }

  async create({ title, type, urgence }) {
    const urgenceId = this._normalizeId(urgence);
    const notif = await Notification.create({
      title,
      type,
      category: "URGENCE",
      urgence: urgenceId,
    });
    await this._cleanupUrgenceDuplicates({ urgenceId });
    return notif;
  }

  async createOwnerPositionRequestNotification({
    ownerUserId,
    requestedBy,
    note = "",
    requestedAt = new Date(),
  }) {
    const trimmedNote = String(note || "").trim();
    const notif = await Notification.create({
      title: "Demande de position maritime",
      type: "NEW",
      category: "OWNER_POSITION_REQUEST",
      senderUser: this._normalizeId(requestedBy),
      recipientUser: this._normalizeId(ownerUserId),
      payload: {
        note: trimmedNote || null,
        requestedAt,
      },
    });
    return notif;
  }

  async createOwnerBoatStatusNotification({
    ownerUserId,
    changedBy = null,
    boatId = null,
    boatName = "",
    serialNumber = "",
    isActive = false,
    note = "",
    changedAt = new Date(),
  }) {
    const safeBoatName = String(boatName || "").trim();
    const safeSerial = String(serialNumber || "").trim().toUpperCase();
    const safeNote = String(note || "").trim();
    const safeIsActive = isActive === true;

    const title = safeIsActive
      ? "Statut bateau active"
      : "Action requise sur votre bateau";

    const notif = await Notification.create({
      title,
      type: "UPDATED",
      category: "OWNER_BOAT_STATUS",
      senderUser: this._normalizeId(changedBy),
      recipientUser: this._normalizeId(ownerUserId),
      payload: {
        boatId: this._normalizeId(boatId),
        boatName: safeBoatName || null,
        serialNumber: safeSerial || null,
        isActive: safeIsActive,
        note: safeNote || null,
        changedAt,
      },
    });

    return notif;
  }

  async updateType(urgenceId, type) {
    const safeType = ["NEW", "UPDATED", "COMPLETED"].includes(type) ? type : "UPDATED";
    const titleByType = {
      NEW: "Nouvelle urgence",
      UPDATED: "Urgence mise a jour",
      COMPLETED: "Urgence cloturee",
    };

    const notif = await Notification.findOneAndUpdate(
      {
        urgence: urgenceId,
        category: "URGENCE",
      },
      {
        $set: {
          type: safeType,
          title: titleByType[safeType],
        },
        $setOnInsert: {
          urgence: urgenceId,
          category: "URGENCE",
          isRead: false,
        },
      },
      {
        new: true,
        upsert: true,
        setDefaultsOnInsert: true,
      }
    );

    await notif.populate("urgence");
    await this._cleanupUrgenceDuplicates({ urgenceId });
    return notif;
  }

  async markAsRead(id, { user } = {}) {
    const scope = this._buildReadScopeForUser(user);
    const notif = await Notification.findOne({
      _id: id,
      ...scope,
    });
    if (!notif) return null;
    notif.isRead = true;
    await notif.save();
    return notif;
  }

  async markOwnerPositionRequestAsRead({ notificationId, ownerUserId }) {
    const notif = await Notification.findOne({
      _id: notificationId,
      recipientUser: ownerUserId,
      category: "OWNER_POSITION_REQUEST",
      isRead: false,
    });
    if (!notif) return null;

    notif.isRead = true;
    notif.payload = {
      ...(notif.payload || {}),
      handledAt: new Date(),
    };
    await notif.save();
    return notif;
  }

  async getPendingOwnerPositionRequests(ownerUserId) {
    return Notification.find({
      recipientUser: ownerUserId,
      category: "OWNER_POSITION_REQUEST",
      isRead: false,
    })
      .sort({ createdAt: -1 })
      .lean();
  }

  async getAllNotifications({ user = null, limit = 100, includeRead = true } = {}) {
    const cappedLimit = Number.isFinite(Number(limit))
      ? Math.max(1, Math.min(200, Number(limit)))
      : 100;

    const query = {
      ...this._buildReadScopeForUser(user),
    };

    if (!includeRead) {
      query.isRead = false;
    }

    if (query.category === "URGENCE") {
      await this._cleanupUrgenceDuplicates();
    }

    return Notification.find(query)
      .populate("urgence")
      .sort({ updatedAt: -1, createdAt: -1 })
      .limit(cappedLimit);
  }

  async getNotificationById(idNotif, { user } = {}) {
    const scope = this._buildReadScopeForUser(user);
    return Notification.findOne({
      _id: idNotif,
      ...scope,
    }).populate("urgence");
  }

  async deleteNotif(idNotif, { user } = {}) {
    const scope = this._buildReadScopeForUser(user);
    return Notification.findOneAndDelete({
      _id: idNotif,
      ...scope,
    });
  }
}

module.exports = new NotificationService();
