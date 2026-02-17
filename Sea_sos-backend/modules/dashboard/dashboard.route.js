const router = require("express").Router();
const controller = require("./dashboard.controller");

router.get("/monthly", controller.monthly);
router.get("/daily", controller.daily);
router.get("/zones", controller.byZone);
router.get("/heatmap", controller.heatmap);

module.exports = router;


