const Urgence = require("../urgence/urgence");
const Zone = require("../zone/zoneSchema");

class DashboardService {

  /* =========================
     📊 Monthly statistics
  ========================== */

  async getMonthlyStats(year = new Date().getFullYear()) {
    const pipeline = [
      {
        $match: {
          createdAt: {
            $gte: new Date(`${year}-01-01`),
            $lte: new Date(`${year}-12-31`)
          }
        }
      },
      {
        $group: {
          _id: { month: { $month: "$createdAt" } },
          total: { $sum: 1 },
          completed: {
            $sum: {
              $cond: [{ $eq: ["$status", "COMPLETED"] }, 1, 0]
            }
          },
          inProgress: {
            $sum: {
              $cond: [{ $eq: ["$status", "IN_PROGRESS"] }, 1, 0]
            }
          }
        }
      }
    ];

    const result = await Urgence.aggregate(pipeline);

    const months = Array(12).fill(0);
    const completed = Array(12).fill(0);
    const inProgress = Array(12).fill(0);

    result.forEach(r => {
      const i = r._id.month - 1;
      months[i] = r.total;
      completed[i] = r.completed;
      inProgress[i] = r.inProgress;
    });

    return { months, completed, inProgress };
  }

  /* =========================
  Daily statistics
  ========================== */
  async getDailyStats() {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;

    const pipeline = [
      {
        $match: {
          $expr: {
            $and: [
              { $eq: [{ $year: "$createdAt" }, year] },
              { $eq: [{ $month: "$createdAt" }, month] }
            ]
          }
        }
      },
      {
        $group: {
          _id: { day: { $dayOfMonth: "$createdAt" } },
          total: { $sum: 1 },
          completed: {
            $sum: { $cond: [{ $eq: ["$status", "COMPLETED"] }, 1, 0] }
          }
        }
      }
    ];

    const result = await Urgence.aggregate(pipeline);

    const daysInMonth = new Date(year, month, 0).getDate();
    const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
    const totals = Array(daysInMonth).fill(0);
    const completed = Array(daysInMonth).fill(0);

    result.forEach(r => {
      const i = r._id.day - 1;
      totals[i] = r.total;
      completed[i] = r.completed;
    });

    return { days, totals, completed };
  }

  /* =========================
   Emergencies by zone
  ========================== */
 
  async getByZone() {
  const zones = await Zone.find({});
  const urgences = await Urgence.find({ zone: { $ne: "Unknown" }, isDeleted: false });

  const counters = {};
  zones.forEach(z => counters[z.name] = 0);

  urgences.forEach(u => {
    if (counters[u.zone] !== undefined) {
      counters[u.zone]++;
    }
  });

  return zones.map(z => ({
    name: z.name,
    count: counters[z.name] || 0,
    geometry: z.geometry
  }));
}


  /* 
    Heatmap
   */
// dashboard.service.js
async getHeatmapData() {
  const urgences = await Urgence.find({
    position: { $ne: null },
    $or: [
      { isDeleted: false },
      { isDeleted: true, status: "COMPLETED", adminValidatedAt: { $ne: null } }
    ]
  })
    .populate("position")
    .select("createdAt status position")
    .lean();

  return urgences
    .filter(u => u.position?.latitude && u.position?.longitude)
    .map(u => ({
      lat: u.position.latitude,
      lng: u.position.longitude,
      createdAt: u.createdAt,
      status: u.status,
      intensity: u.status === "NEW" ? 3 : u.status === "IN_PROGRESS" ? 2 : 1
    }));
}




}

module.exports = new DashboardService();
