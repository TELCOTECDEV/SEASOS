var express = require('express');
var router = express.Router();
const controller = require('../modules/urgence/urgenceController');
const upload = require('../middlewares/multer');
const { authenticate } = require('../middlewares/AuthMiddleware');
const urgenceService = require('../modules/urgence/urgenceService');
const fileService = require('../services/fileService');
router.get("/", controller.getPaginated);
router.get("/all", controller.getAll);
router.patch('/:id/descriptions', upload.any() , controller.addEmergencyInformation);
router.patch('/:id/assign-inspector', authenticate, controller.assignInspector);
router.patch('/:id/validate-archive', authenticate, controller.validateAndArchive);
router.post('/dedup/run-now', authenticate, controller.runDedupNow);
router.get('/:id/patrol-track', authenticate, controller.getPatrolTrack);
router.get("/infos/:id", controller.getById);
router.post("/", controller.create);
router.patch("/update/:id", authenticate, controller.update);
router.patch("/complete/:id", authenticate, controller.complete);
router.get("/export/csv", controller.exportCSV);
router.get("/export/pdf", controller.exportPDF);
// ✅ GET - Récupérer une urgence avec ses fichiers
router.get('/:id', async (req, res) => {
  try {
    const urgenceId = req.params.id;
    console.log('[BACKEND] GET /api/urgences/:id');
    console.log('urgenceId: ' + urgenceId);

    const urgence = await urgenceService.getUrgenceWithFiles(urgenceId);

    res.json({
      success: true,
      urgence: urgence
    });

  } catch (error) {
    console.error('❌ Erreur:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});
// ✅ DELETE - Supprimer un fichier attaché à une urgence
router.delete('/:urgenceId/attachments/:fileId', async (req, res) => {
  try {
    const { urgenceId, fileId } = req.params;

    console.log('═══════════════════════════════════════');
    console.log('🗑️ [BACKEND] DELETE /api/urgences/:urgenceId/attachments/:fileId');
    console.log('═══════════════════════════════════════');
    console.log('urgenceId: ' + urgenceId);
    console.log('fileId: ' + fileId);

    // ✅ Supprimer le fichier physique et la BD
    await fileService.deleteFile(fileId);

    // ✅ Mettre à jour l'urgence (retirer le fileId)
    const urgence = await urgenceService.removeAttachment(urgenceId, fileId);

    console.log('');
    console.log('═══════════════════════════════════════');
    console.log('✅ Fichier supprimé');
    console.log('═══════════════════════════════════════');

    res.json({
      success: true,
      message: 'Fichier supprimé avec succès',
      urgence: urgence
    });

  } catch (error) {
    console.error('❌ Erreur suppression fichier:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
