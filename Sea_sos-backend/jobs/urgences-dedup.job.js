const cron = require("node-cron");
const Urgence = require("../modules/urgence/urgence");
const Notification = require("../modules/notification/notification.model");

const CRON_EXPR = process.env.URGENCES_DEDUP_CRON || "*/10 * * * *";
const ENABLED = process.env.ENABLE_URGENCES_DEDUP_JOB !== "false";
const DECIMALS = Number(process.env.URGENCES_DEDUP_DECIMALS || 4);

const STATUS_WEIGHT = {
  NEW: 1,
  IN_PROGRESS: 2,
  SEMI_VALIDATED: 3,
  COMPLETED: 4,
};

function roundCoord(value, decimals = 4) {
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return n.toFixed(decimals);
}

function hasValue(v) {
  return !(v === null || v === undefined || v === "");
}

function isMeaningfulPhone(v) {
  const s = String(v || "").trim();
  return s.length > 0 && s !== "00000000";
}

function statusRank(status) {
  return STATUS_WEIGHT[String(status || "").trim().toUpperCase()] || 0;
}

function scoreCompleteness(u) {
  let score = 0;
  if (isMeaningfulPhone(u.num_tel)) score += 1;
  if (hasValue(u.zone) && u.zone !== "Unknown") score += 1;
  if (hasValue(u.boatSize)) score += 1;
  if (hasValue(u.numberOfPeople)) score += 1;
  if (hasValue(u.description)) score += 2;
  if (Array.isArray(u.attachments) && u.attachments.length > 0) score += 2;
  if (hasValue(u.assignedInspector)) score += 1;
  if (hasValue(u.assignedAt)) score += 1;
  if (hasValue(u.completedAt)) score += 1;
  return score;
}

function chooseKeeper(urgences) {
  return urgences
    .slice()
    .sort((a, b) => {
      const statusDiff = statusRank(b.status) - statusRank(a.status);
      if (statusDiff !== 0) return statusDiff;

      const updatedAtDiff =
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      if (updatedAtDiff !== 0) return updatedAtDiff;

      return scoreCompleteness(b) - scoreCompleteness(a);
    })[0];
}

function dedupeIds(values = []) {
  return [...new Set(values.filter(Boolean).map(String))];
}

async function deduplicateUrgencesByPosition() {
  const urgences = await Urgence.find({ isDeleted: false })
    .populate("position")
    .lean();

  const groups = new Map();

  for (const u of urgences) {
    const lat = roundCoord(u?.position?.latitude, DECIMALS);
    const lng = roundCoord(u?.position?.longitude, DECIMALS);
    if (!lat || !lng) continue;
    const key = `${lat},${lng}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(u);
  }

  let mergedCount = 0;
  let deletedCount = 0;
  let deletedNotificationCount = 0;

  for (const [, list] of groups.entries()) {
    if (list.length < 2) continue;

    const keeper = chooseKeeper(list);
    const duplicates = list.filter((u) => String(u._id) !== String(keeper._id));
    if (duplicates.length === 0) continue;

    const patch = {};
    let attachments = dedupeIds(Array.isArray(keeper.attachments) ? keeper.attachments : []);
    let bestStatus = String(keeper.status || "NEW").toUpperCase();

    for (const d of duplicates) {
      if (!hasValue(keeper.description) && !hasValue(patch.description) && hasValue(d.description)) {
        patch.description = d.description;
      }
      if (!hasValue(keeper.boatSize) && !hasValue(patch.boatSize) && hasValue(d.boatSize)) {
        patch.boatSize = d.boatSize;
      }
      if (
        !hasValue(keeper.numberOfPeople) &&
        !hasValue(patch.numberOfPeople) &&
        hasValue(d.numberOfPeople)
      ) {
        patch.numberOfPeople = d.numberOfPeople;
      }
      if (
        (!hasValue(keeper.zone) || keeper.zone === "Unknown") &&
        !hasValue(patch.zone) &&
        hasValue(d.zone) &&
        d.zone !== "Unknown"
      ) {
        patch.zone = d.zone;
      }
      if (!isMeaningfulPhone(keeper.num_tel) && !isMeaningfulPhone(patch.num_tel) && isMeaningfulPhone(d.num_tel)) {
        patch.num_tel = d.num_tel;
      }
      if (!hasValue(keeper.assignedInspector) && !hasValue(patch.assignedInspector) && hasValue(d.assignedInspector)) {
        patch.assignedInspector = d.assignedInspector;
      }
      if (!hasValue(keeper.assignedAt) && !hasValue(patch.assignedAt) && hasValue(d.assignedAt)) {
        patch.assignedAt = d.assignedAt;
      }
      if (!hasValue(keeper.completedAt) && !hasValue(patch.completedAt) && hasValue(d.completedAt)) {
        patch.completedAt = d.completedAt;
      }
      if (statusRank(d.status) > statusRank(bestStatus)) {
        bestStatus = String(d.status || bestStatus).toUpperCase();
      }

      attachments = dedupeIds([
        ...attachments,
        ...(Array.isArray(d.attachments) ? d.attachments : []),
      ]);
    }

    if (bestStatus !== String(keeper.status || "").toUpperCase()) {
      patch.status = bestStatus;
    }

    const keeperAttachments = dedupeIds(Array.isArray(keeper.attachments) ? keeper.attachments : []);
    if (attachments.length !== keeperAttachments.length) {
      patch.attachments = attachments;
    }

    if (Object.keys(patch).length > 0) {
      await Urgence.findByIdAndUpdate(keeper._id, { $set: patch });
      mergedCount += 1;
    }

    const duplicateIds = duplicates.map((d) => d._id);
    const notificationDeleteResult = await Notification.deleteMany({
      urgence: { $in: duplicateIds },
    });
    deletedNotificationCount += notificationDeleteResult.deletedCount || 0;

    const urgenceDeleteResult = await Urgence.deleteMany(
      { _id: { $in: duplicateIds } }
    );
    deletedCount += urgenceDeleteResult.deletedCount || 0;
  }

  const stats = {
    scanned: urgences.length,
    mergedCount,
    archivedCount: deletedCount,
    deletedCount,
    deletedNotificationCount,
    decimals: DECIMALS,
  };

  if (mergedCount > 0 || deletedCount > 0 || deletedNotificationCount > 0) {
    console.log("[cron][urgences-dedup]", stats);
  }

  return stats;
}

if (ENABLED) {
  cron.schedule(CRON_EXPR, async () => {
    try {
      await deduplicateUrgencesByPosition();
    } catch (err) {
      console.error("[cron][urgences-dedup] error:", err);
    }
  });
  console.log(`[cron] urgences-dedup enabled (${CRON_EXPR})`);
}

module.exports = {
  deduplicateUrgencesByPosition,
};
