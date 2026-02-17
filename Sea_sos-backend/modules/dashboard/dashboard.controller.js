const dashboardService = require("./dashboard.service");

exports.byZone = async (req, res) => {
  const data = await dashboardService.getByZone();
  res.json({ data });
};
exports.monthly = async (req, res) => {
  const data = await dashboardService.getMonthlyStats();
  res.json({ data });
};

exports.daily = async (req, res) => {
  const data = await dashboardService.getDailyStats();
  res.json({ data });
};

exports.heatmap = async (req, res) => {
  const data = await dashboardService.getHeatmapData();
  res.json({ data });
};
