const cron = require("node-cron");
const Urgence = require("../modules/urgence/urgence");
const Notification = require("../modules/notification/notification.model");
const UrgenceEvents = require("../events/urgence.events");
/*
cron.schedule("* * * * *", async () => {
  try {
    console.log("⏱️ Cron urgences check running...");

    const urgences = await Urgence.find({});

    for (const urgence of urgences) {
      const exists = await Notification.findOne({
        urgence: urgence._id,
        type: { $in: ["NEW", "UPDATED"] },
      });

      if (!exists) {
        await Notification.create({
          title: "Urgence toujours non traitée",
          type: "NEW",
          urgence: urgence._id,
        });

        console.log("🔔 Notification created for urgence:", urgence._id);

        UrgenceEvents?.update?.(urgence);
      }
    }
  } catch (err) {
    console.error("❌ Cron urgence error:", err);
  }
});

*/