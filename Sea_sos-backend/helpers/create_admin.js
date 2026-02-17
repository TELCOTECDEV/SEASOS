const User = require("../models/Users/user");

async function createAdminService() {
  try {
    console.log("👉 Vérification de l'admin...");
    const existingAdmin = await User.findOne({ email: "admin@admin.tn" });
    if (existingAdmin) {
      await User.deleteMany({ email: "admin@admin.tn" });
      console.log("🗑️ Ancien admin supprimé s'il existait.");
    }
    const admin = new User({
      fullname: "admin",
      email: "admin@admin.tn",
      password: "admin123",
      role: "ADMIN",
    });
    await admin.save(admin);
    console.log("✅ Admin créé avec succès !");
  } catch (err) {
    console.error("❌ Erreur création admin:", err);
  }
}



module.exports = createAdminService;