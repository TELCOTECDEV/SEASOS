const cron = require("node-cron");
const Urgence = require("./urgence");
const UrgenceEvents = require("../../events/urgence.events");

const EXPIRATION_DAYS = 7;

cron.schedule("0 2 * * *", async () => {
  console.log("🕒 Expiration des urgences...");

  const expirationDate = new Date();
  expirationDate.setDate(expirationDate.getDate() - EXPIRATION_DAYS);

  const expiredUrgences = await Urgence.find({
    status: "COMPLETED",
    completedAt: { $lte: expirationDate }
  });

  for (const urgence of expiredUrgences) {
    await urgence.deleteOne();
    UrgenceEvents.expired(urgence);
  }

  console.log(`✅ ${expiredUrgences.length} urgences expirées`);
});
