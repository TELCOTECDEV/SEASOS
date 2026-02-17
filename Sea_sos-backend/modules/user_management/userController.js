// controllers/UserControllers.js
const UserService = require("./UserServices");

exports.findAllUsers = async (req, res) => {
  try {
    const { page = 0, size = 10, search = "", role = "", status = "" } = req.query || {};
    const result = await UserService.findAllUsers({ page, size, search, role, status });
    return res.status(200).json(result);
  } catch (err) {
    console.log(err);
    return res.status(500).send({
      message: err.message || "Some error occurred while retrieving users.",
    });
  }
};

exports.createUser = async (req, res) => {
  try {
    console.log("user from frontend :", JSON.stringify(req.body, null, 2));
    const user = await UserService.createUser(req.body);
    console.log("User cree :", JSON.stringify(user, null, 2));
    return res.status(201).json({
      message: `Utilisateur ${user.role} cree avec succes !`,
      user,
    });
  } catch (err) {
    console.error("createUser error:", err);
    if (err?.message === "Role non reconnu") {
      return res.status(400).json({ message: err.message });
    }

    if (err.code === 11000 || err.code === 422) {
      let duplicatedFields = [];

      if (err.keyValue && Object.keys(err.keyValue).length > 0) {
        duplicatedFields = Object.keys(err.keyValue);
      } else {
        const regex = /index: (.+?) dup key/;
        const match = err.message.match(regex);
        if (match && match[1]) {
          duplicatedFields.push(match[1].split("_")[0]);
        }
      }

      const message = `Erreur : ${duplicatedFields.join(", ")} deja existant(s).`;
      return res.status(400).json({ message, fields: duplicatedFields });
    }

    if (err.name === "ValidationError") {
      const fields = Object.keys(err.errors);
      const message = "Erreur de validation sur les champs : " + fields.join(", ");
      return res.status(400).json({ message, fields });
    }

    return res.status(500).json({
      message: err?.message || "Erreur serveur interne",
    });
  }
};

exports.updateUser = async (req, res) => {
  if (!req.body) return res.status(400).send({ message: "Data to update can not be empty!" });
  try {
    const updated = await UserService.updateUser(req.params.id, req.body);
    if (!updated) {
      return res.status(400).send({ message: "Aucune donnee autorisee a mettre a jour." });
    }
    return res.send({ message: "User updated successfully.", updated });
  } catch (err) {
    return res.status(500).send({ message: "Error updating user with id=" + req.params.id });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    await UserService.deleteUser(req.params.id);
    return res.send({ message: "User deleted successfully!" });
  } catch (err) {
    return res.status(500).send({ message: "Could not delete user with id=" + req.params.id });
  }
};

exports.findUserByEmail = async (req, res) => {
  try {
    const user = await UserService.findUserByEmail(req.params.email);
    if (!user) return res.status(404).send({ message: "User not found with email " + req.params.email });
    return res.send(user);
  } catch (err) {
    return res.status(500).send({ message: "Error retrieving user with email=" + req.params.email });
  }
};

exports.findUserById = async (req, res) => {
  try {
    const user = await UserService.findUserById(req.params.id);
    if (!user) return res.status(404).send({ message: "User not found" });
    return res.send(user);
  } catch (err) {
    return res.status(500).send({ message: err.message });
  }
};

exports.getUsersByRole = async (req, res) => {
  try {
    const { role } = req.query;
    if (!role) return res.status(400).json({ message: "Role query parameter is required" });

    const users = await UserService.getUsersByRole(role);
    return res.json(users);
  } catch (err) {
    return res.status(500).json({ message: "Internal server error" });
  }
};

exports.requestOwnerPosition = async (req, res) => {
  try {
    const { note = "" } = req.body || {};
    const result = await UserService.requestOwnerPosition(req.params.id, {
      requestedBy: req.user?._id,
      note,
    });

    return res.status(200).json({
      success: true,
      message: "Demande de position envoyee au proprietaire",
      owner: result.owner,
      requestedAt: result.requestedAt,
      socketEmitted: result.socketEmitted,
      notificationId: result.notificationId,
    });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
};

exports.getMyPendingOwnerPositionRequests = async (req, res) => {
  try {
    if (req.user?.role !== "OWNER") {
      return res.status(403).json({ success: false, message: "Acces reserve aux proprietaires" });
    }

    const requests = await UserService.getPendingOwnerPositionRequests(req.user._id);
    return res.status(200).json({
      success: true,
      count: requests.length,
      requests,
    });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
};

exports.submitMyPositionResponse = async (req, res) => {
  try {
    if (req.user?.role !== "OWNER") {
      return res.status(403).json({ success: false, message: "Acces reserve aux proprietaires" });
    }

    const result = await UserService.submitOwnerPositionResponse(req.user._id, {
      requestId: req.body?.requestId,
      latitude: req.body?.latitude,
      longitude: req.body?.longitude,
      accuracy: req.body?.accuracy,
      speed: req.body?.speed,
      source: req.body?.source,
    });

    return res.status(200).json({
      success: true,
      message: "Position proprietaire recue",
      requestId: result.requestId,
      position: result.position,
      owner: result.owner,
    });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
};

exports.deactivateUserAccount = async (req, res) => {
  try {
    const { reason = "" } = req.body || {};
    const user = await UserService.deactivateUserAccount(req.params.id, {
      reason,
      disabledBy: req.user?._id,
    });
    return res.status(200).json({
      success: true,
      message: "Compte desactive avec succes",
      user,
    });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
};

exports.reactivateUserAccount = async (req, res) => {
  try {
    const user = await UserService.reactivateUserAccount(req.params.id);
    return res.status(200).json({
      success: true,
      message: "Compte reactive avec succes",
      user,
    });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
};

