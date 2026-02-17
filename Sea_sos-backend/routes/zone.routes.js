const express = require("express");
const router = express.Router();
const ZoneController = require("../modules/zone/zoneController");

// Routes
router.post("/", ZoneController.createZone);       
router.get("/", ZoneController.getZones);         
router.get("/:id", ZoneController.getZone);

module.exports = router;
