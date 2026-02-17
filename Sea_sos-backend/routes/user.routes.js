var express = require('express');
var router = express.Router();
const user = require("../modules/user_management/userController");
const { authenticate, authorize } = require("../middlewares/AuthMiddleware");
// const multer = require('multer');
// const upload = multer({ dest: 'uploads/' })

// Retrieve all Users
router.get("/find-all", authenticate, authorize(["ADMIN", "AGENT"]), user.findAllUsers);
// Retrieve a single User with email
router.get("/email/:email", authenticate, authorize(["ADMIN", "AGENT"]), user.findUserByEmail);
// Retrieve a single User with id
router.get("/find/:id", authenticate, authorize(["ADMIN", "AGENT"]), user.findUserById);
// Create a new User
router.post("/create", authenticate, authorize(["ADMIN"]), user.createUser);
// Update a User with id
router.patch("/update/:id", authenticate, authorize(["ADMIN"]), user.updateUser);
// Delete a User with id
router.delete("/delete/:id", authenticate, authorize(["ADMIN"]), user.deleteUser);

// Owner async position request workflow (offline-safe via persisted notifications)
router.get(
  "/me/owner-position-requests/pending",
  authenticate,
  authorize(["OWNER"]),
  user.getMyPendingOwnerPositionRequests
);
router.post(
  "/me/owner-position-response",
  authenticate,
  authorize(["OWNER"]),
  user.submitMyPositionResponse
);

// Admin actions on owner account lifecycle
router.patch("/:id/request-owner-position", authenticate, authorize(["ADMIN"]), user.requestOwnerPosition);
router.patch("/:id/deactivate-account", authenticate, authorize(["ADMIN"]), user.deactivateUserAccount);
router.patch("/:id/reactivate-account", authenticate, authorize(["ADMIN"]), user.reactivateUserAccount);

router.get('/', authenticate, authorize(["ADMIN", "AGENT"]), user.getUsersByRole);

module.exports = router; 
