const express = require("express");
const router = express.Router();

const { authenticate } = require("../middlewares/AuthMiddleware");
const upload = require("../middlewares/multer");
const patrolTrackingController = require("../modules/patrol_tracking/patrolTracking.controller");
const urgenceController = require("../modules/urgence/urgenceController");

router.post("/positions", authenticate, (req, res) =>
  patrolTrackingController.pushPosition(req, res)
);
router.get("/tracks/me", authenticate, (req, res) =>
  patrolTrackingController.getMyTrack(req, res)
);
router.get("/tracks", authenticate, (req, res) =>
  patrolTrackingController.getAuditTrack(req, res)
);
router.get("/emergencies/active", authenticate, (req, res) =>
  urgenceController.getActiveForInspector(req, res)
);
router.patch("/emergencies/:id/status", authenticate, (req, res) =>
  urgenceController.updateAssignedStatus(req, res)
);
router.patch("/emergencies/:id/report", authenticate, upload.any(), (req, res) =>
  urgenceController.submitAssignedReport(req, res)
);
router.patch("/emergencies/:id/decline", authenticate, (req, res) =>
  urgenceController.declineAssigned(req, res)
);

module.exports = router;
