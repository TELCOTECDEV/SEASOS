const mongoose = require("mongoose");
const patrolTrackingService = require("./patrolTracking.service");

class PatrolTrackingController {
  async pushPosition(req, res) {
    try {
      if (!req.user?._id) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const {
        lat,
        lng,
        accuracy = null,
        speed = null,
        heading = null,
        deviceTime,
        boatId = null,
        sessionId = null,
        source = "GPS_STREAM",
      } = req.body || {};

      const latitude = Number(lat);
      const longitude = Number(lng);

      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
        return res.status(400).json({ message: "Invalid lat/lng payload" });
      }
      if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
        return res.status(400).json({ message: "Coordinates out of range" });
      }

      const parsedTime = deviceTime ? new Date(deviceTime) : new Date();
      if (Number.isNaN(parsedTime.getTime())) {
        return res.status(400).json({ message: "Invalid deviceTime format" });
      }

      const point = await patrolTrackingService.createPoint({
        user: req.user._id,
        boat:
          boatId && mongoose.Types.ObjectId.isValid(boatId)
            ? boatId
            : null,
        session:
          sessionId && mongoose.Types.ObjectId.isValid(sessionId)
            ? sessionId
            : null,
        latitude,
        longitude,
        accuracy:
          accuracy === null || accuracy === undefined
            ? null
            : Number(accuracy),
        speed: speed === null || speed === undefined ? null : Number(speed),
        heading:
          heading === null || heading === undefined ? null : Number(heading),
        deviceTime: parsedTime,
        source: source === "SCHEDULED_PING" ? "SCHEDULED_PING" : "GPS_STREAM",
      });

      return res.status(201).json({
        success: true,
        point: {
          id: point._id,
          lat: point.latitude,
          lng: point.longitude,
          deviceTime: point.deviceTime,
          source: point.source,
        },
      });
    } catch (error) {
      console.error("pushPosition:", error);
      return res.status(500).json({ message: "Erreur serveur" });
    }
  }

  async getMyTrack(req, res) {
    try {
      if (!req.user?._id) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const from = req.query.from ? new Date(req.query.from) : null;
      const to = req.query.to ? new Date(req.query.to) : null;
      if ((from && Number.isNaN(from.getTime())) || (to && Number.isNaN(to.getTime()))) {
        return res.status(400).json({ message: "Invalid from/to date format" });
      }

      const result = await patrolTrackingService.getTrack({
        userId: req.user._id,
        from,
        to,
        limit: req.query.limit,
      });

      return res.status(200).json(result);
    } catch (error) {
      console.error("getMyTrack:", error);
      return res.status(500).json({ message: "Erreur serveur" });
    }
  }

  async getAuditTrack(req, res) {
    try {
      if (!req.user?.role || !["ADMIN", "AGENT"].includes(req.user.role)) {
        return res.status(403).json({ message: "Access forbidden" });
      }

      const from = req.query.from ? new Date(req.query.from) : null;
      const to = req.query.to ? new Date(req.query.to) : null;
      if ((from && Number.isNaN(from.getTime())) || (to && Number.isNaN(to.getTime()))) {
        return res.status(400).json({ message: "Invalid from/to date format" });
      }

      const result = await patrolTrackingService.getTrack({
        userId: req.query.userId || null,
        boatId: req.query.boatId || null,
        sessionId: req.query.sessionId || null,
        from,
        to,
        limit: req.query.limit,
      });

      return res.status(200).json(result);
    } catch (error) {
      console.error("getAuditTrack:", error);
      return res.status(500).json({ message: "Erreur serveur" });
    }
  }
}

module.exports = new PatrolTrackingController();
