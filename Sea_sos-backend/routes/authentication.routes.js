var express = require('express');
var router = express.Router();
const multer = require('multer');
const {
  login,
  logout,
  registerOwner,
  getPendingOwners,
  reviewOwner,
} = require('../modules/authenticatiion/authenticationController');
const { authorize, authenticate } = require('../middlewares/AuthMiddleware');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 25 * 1024 * 1024,
    files: 12,
  },
});

router.post('/verify', authorize);
router.post('/login', login);
router.post('/logout', logout);

// Mobile SeaSOS - owner onboarding
router.post(
  '/register-owner',
  upload.fields([
    { name: 'identityDocument', maxCount: 2 },
    { name: 'boatDocuments', maxCount: 10 },
    { name: 'files', maxCount: 10 },
  ]),
  registerOwner
);

// Admin review workflow
router.get('/owners/pending', authenticate, authorize(['ADMIN', 'AGENT']), getPendingOwners);
router.patch('/owners/:userId/review', authenticate, authorize(['ADMIN', 'AGENT']), reviewOwner);

router.get('/me', authenticate, (req, res) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  res.json({
    user: {
      id: req.user._id,
      fullname: req.user.fullname,
      email: req.user.email,
      phone: req.user.phone != null ? String(req.user.phone) : null,
      identityNumber: req.user.identityNumber || null,
      identityType: req.user.identityType || null,
      role: req.user.role,
      verificationStatus: req.user.verificationStatus,
    },
  });
});

router.get('/check', authenticate, (req, res) => {
  if (req.user) {
    res.json({
      isAuthenticated: true,
      fullname: req.user.fullname,
      role: req.user.role,
      verificationStatus: req.user.verificationStatus,
      authChecked: true,
    });
  } else {
    res.status(401).json({ isAuthenticated: false });
  }
});

module.exports = router;
