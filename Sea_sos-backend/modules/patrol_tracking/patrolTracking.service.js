const PatrolTrackPoint = require("./patrolTrackPoint.model");

class PatrolTrackingService {
  async createPoint(payload) {
    return PatrolTrackPoint.create(payload);
  }

  async getTrack({
    userId,
    boatId,
    sessionId,
    from,
    to,
    limit = 5000,
  }) {
    const query = {};
    if (userId) query.user = userId;
    if (boatId) query.boat = boatId;
    if (sessionId) query.session = sessionId;

    if (from || to) {
      query.deviceTime = {};
      if (from) query.deviceTime.$gte = from;
      if (to) query.deviceTime.$lte = to;
    }

    const safeLimit = Math.min(Math.max(Number(limit) || 1000, 1), 10000);
    const points = await PatrolTrackPoint.find(query)
      .sort({ deviceTime: 1 })
      .limit(safeLimit)
      .lean();

    const totalDistanceMeters = this.#computeDistance(points);
    return {
      points,
      meta: {
        count: points.length,
        totalDistanceMeters,
        from: from || null,
        to: to || null,
      },
    };
  }

  #computeDistance(points) {
    if (!Array.isArray(points) || points.length < 2) return 0;
    let total = 0;

    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const curr = points[i];
      total += this.#haversineMeters(
        prev.latitude,
        prev.longitude,
        curr.latitude,
        curr.longitude
      );
    }
    return Math.round(total);
  }

  #haversineMeters(lat1, lon1, lat2, lon2) {
    const toRad = (v) => (v * Math.PI) / 180;
    const R = 6371000;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) *
        Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }
}

module.exports = new PatrolTrackingService();
