// routes/boat.routes.js - AVEC MULTER

const express = require('express');
const router = express.Router();
const multer = require('multer');
const boatController = require('../modules/boat/boatController');
const { authorize, authenticate } = require('../middlewares/AuthMiddleware');

// ============================================
// CONFIGURATION MULTER
// ============================================
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  console.log(`Fichier recu: ${file.originalname} (${file.mimetype})`);

  const allowedMimes = [
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
  ];

  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new Error(
        `Format non autorise: ${file.mimetype}. Acceptes: PDF, JPEG, PNG, GIF, WebP`
      ),
      false
    );
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024,
    files: 10,
  },
});

// ============================================
// ROUTES BATEAU
// ============================================

router.post('/create', authenticate, upload.array('files', 10), boatController.createBoat);
router.get('/', boatController.getAllBoats);
router.get('/mine', authenticate, authorize(['OWNER', 'ADMIN', 'AGENT']), boatController.getMyBoats);
router.get('/owner/audit', authenticate, authorize(['OWNER', 'ADMIN', 'AGENT']), boatController.getOwnerBoatAudit);
router.get('/owner/audit/pdf', authenticate, authorize(['OWNER', 'ADMIN', 'AGENT']), boatController.exportOwnerBoatAuditPdf);

// Proprietaire: ajouter un autre bateau
router.post(
  '/owner/add',
  authenticate,
  authorize(['OWNER']),
  upload.array('files', 10),
  boatController.addBoatForOwner
);

// Proprietaire: demander acces a la mer
router.patch(
  '/owner/:id/request-sea-access',
  authenticate,
  authorize(['OWNER']),
  boatController.requestSeaAccess
);

router.patch(
  '/owner/:id/request-correction',
  authenticate,
  authorize(['OWNER']),
  boatController.requestBoatCorrectionForOwner
);

// Proprietaire/Admin/Agent: generer PDF autorisation acces mer (si approuvee)
router.get(
  '/owner/:id/sea-access-permit-pdf',
  authenticate,
  authorize(['OWNER', 'ADMIN', 'AGENT']),
  boatController.generateSeaAccessPermitPdf
);

// Admin/Agent: demandes en attente
router.get(
  '/sea-access/pending',
  authenticate,
  authorize(['ADMIN', 'AGENT']),
  boatController.getPendingSeaAccessRequests
);

// Admin/Agent: review demande acces mer
router.patch(
  '/sea-access/:id/review',
  authenticate,
  authorize(['ADMIN', 'AGENT']),
  boatController.reviewSeaAccessRequest
);

router.get('/search/query', boatController.searchBoats);
router.get('/serial/:serialNumber', boatController.getBoatBySerialNumber);
router.get('/status/unavailable', boatController.getUnavailableBoats);
router.get('/stats/count', boatController.countBoats);

router.get('/:id', boatController.getBoatById);
router.put('/:id', boatController.updateBoat);
router.delete('/:id', boatController.deleteBoat);
router.get('/:id/files', boatController.getBoatFiles);
router.patch('/:id/activate', authenticate, authorize(['ADMIN', 'AGENT']), boatController.setBoatActive);
router.patch('/:id/deactivate', authenticate, authorize(['ADMIN', 'AGENT']), boatController.setBoatInactive);

// ============================================
// GESTION D'ERREURS MULTER
// ============================================
router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        error: 'Fichier trop volumineux (max 50MB)',
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        error: 'Trop de fichiers (max 10)',
      });
    }
  }

  if (err && err.message) {
    return res.status(400).json({
      success: false,
      error: err.message,
    });
  }

  next(err);
});

module.exports = router;
