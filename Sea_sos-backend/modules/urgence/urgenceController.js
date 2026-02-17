const urgenceService = require("./urgenceService");
const exportService = require("../../helpers/export.service");
const fileService = require("../../services/fileService");
const { deduplicateUrgencesByPosition } = require("../../jobs/urgences-dedup.job");

class UrgenceController {
  async getAll(req, res) {
    try {
      const urgences = await urgenceService.getAllUrgences();
      return res.status(200).json(urgences);
    } catch (err) {
      console.error("getAll:", err);
      return res.status(500).json({ message: "Erreur serveur" });
    }
  }

  async getPaginated(req, res) {
    try {
      const result = await urgenceService.paginate(req.query);
      return res.status(200).json(result);
    } catch (err) {
      console.error("getPaginated:", err);
      return res.status(500).json({ message: "Erreur serveur" });
    }
  }

  async getById(req, res) {
    try {
      const urgence = await urgenceService.getUrgenceById(req.params.id);
      if (!urgence) {
        return res.status(404).json({ message: "Urgence non trouvee" });
      }
      return res.status(200).json(urgence);
    } catch (err) {
      console.error("getById:", err);
      return res.status(500).json({ message: "Erreur serveur" });
    }
  }

  async create(req, res) {
    try {
      const urgence = await urgenceService.createUrgence(req.body);
      return res.status(201).json(urgence);
    } catch (err) {
      console.error("create:", err);
      return res.status(400).json({ message: err.message });
    }
  }

  async update(req, res) {
    try {
      if (!req.user?.role || !["ADMIN", "AGENT"].includes(req.user.role)) {
        return res.status(403).json({ message: "Access forbidden" });
      }
      const urgence = await urgenceService.updateUrgence(req.params.id);
      if (!urgence) {
        return res.status(404).json({ message: "Urgence non trouvee" });
      }
      return res.status(200).json(urgence);
    } catch (err) {
      console.error("update:", err);
      return res.status(400).json({ message: err.message });
    }
  }

  async complete(req, res) {
    try {
      if (!req.user?.role || !["ADMIN", "AGENT"].includes(req.user.role)) {
        return res.status(403).json({ message: "Access forbidden" });
      }
      const data = await urgenceService.completeUrgence(req.params.id);
      if (!data) {
        return res.status(404).json({ message: "Urgence non trouvee" });
      }
      return res.status(200).json(data);
    } catch (err) {
      console.error("complete:", err);
      return res.status(400).json({ message: err.message });
    }
  }

  async exportPDF(req, res) {
    try {
      const data = await urgenceService.getAllForExport(req.query);
      await exportService.exportPDF(res, data);
    } catch (err) {
      console.error("exportPDF:", err);
      res.status(500).json({ message: "Erreur export PDF" });
    }
  }

  async exportCSV(req, res) {
    try {
      const data = await urgenceService.getAllForExport(req.query);
      await exportService.exportCSV(res, data);
    } catch (err) {
      console.error("exportCSV:", err);
      res.status(500).json({ message: "Erreur export CSV" });
    }
  }

  async addEmergencyInformation(req, res) {
    try {
      const urgenceId = req.params.id;

      const updateData = {
        boatSize: req.body.boatSize ? parseInt(req.body.boatSize) : null,
        numberOfPeople: req.body.numberOfPeople ? parseInt(req.body.numberOfPeople) : null,
        description: req.body.description || "",
      };

      const fileIds = [];
      if (req.files && req.files.length > 0) {
        for (const file of req.files) {
          const fileRecord = await fileService.saveUrgenceFile(
            file,
            urgenceId,
            file.fieldname === "image" ? "Image de l'urgence" : "Video de l'urgence"
          );
          fileIds.push(fileRecord._id);
        }
      }

      if (fileIds.length > 0) {
        updateData.attachments = fileIds;
      }

      const urgence = await urgenceService.addEmergencyInformation(urgenceId, updateData);
      res.json({
        success: true,
        message: "Informations d'urgence mises a jour",
        urgence,
        files: fileIds,
      });
    } catch (error) {
      console.error("addEmergencyInformation:", error);
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  async assignInspector(req, res) {
    try {
      if (!req.user?.role || !["ADMIN", "AGENT"].includes(req.user.role)) {
        return res.status(403).json({ message: "Access forbidden" });
      }
      const { inspectorId } = req.body || {};
      if (!inspectorId) {
        return res.status(400).json({ message: "inspectorId est requis" });
      }

      const urgence = await urgenceService.assignInspector(req.params.id, inspectorId);
      return res.status(200).json({
        message: "Urgence affectee a l'inspecteur",
        urgence,
      });
    } catch (err) {
      console.error("assignInspector:", err);
      return res.status(400).json({ message: err.message || "Erreur serveur" });
    }
  }

  async getActiveForInspector(req, res) {
    try {
      if (!req.user?._id) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      if (req.user.role !== "INSPECTOR") {
        return res.status(403).json({ message: "Acces reserve aux inspecteurs" });
      }

      const urgence = await urgenceService.getActiveAssignedForInspector(req.user._id);
      console.log("[mobile][getActiveForInspector]", {
        userId: String(req.user._id),
        role: req.user.role,
        returnedUrgenceId: urgence ? String(urgence._id) : null,
        returnedStatus: urgence ? urgence.status : null,
      });
      return res.status(200).json({ emergency: urgence || null });
    } catch (err) {
      console.error("getActiveForInspector:", err);
      return res.status(500).json({ message: "Erreur serveur" });
    }
  }

  async updateAssignedStatus(req, res) {
    try {
      if (!req.user?._id) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      if (req.user.role !== "INSPECTOR") {
        return res.status(403).json({ message: "Acces reserve aux inspecteurs" });
      }

      const status = String(req.body?.status || "").trim().toUpperCase();
      const urgence = await urgenceService.updateAssignedStatus({
        urgenceId: req.params.id,
        inspectorUserId: req.user._id,
        status,
        reportNote: req.body?.reportNote,
      });

      return res.status(200).json({ emergency: urgence });
    } catch (err) {
      console.error("updateAssignedStatus:", err);
      return res.status(400).json({ message: err.message || "Erreur serveur" });
    }
  }

  async submitAssignedReport(req, res) {
    try {
      if (!req.user?._id) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      if (req.user.role !== "INSPECTOR") {
        return res.status(403).json({ message: "Acces reserve aux inspecteurs" });
      }

      const reportNote = String(req.body?.reportNote || "").trim();
      const files = Array.isArray(req.files) ? req.files : [];

      const urgence = await urgenceService.submitAssignedReport({
        urgenceId: req.params.id,
        inspectorUserId: req.user._id,
        reportNote,
        files,
      });

      return res.status(200).json({
        message: "Rapport inspecteur enregistre",
        emergency: urgence,
      });
    } catch (err) {
      console.error("submitAssignedReport:", err);
      return res.status(400).json({ message: err.message || "Erreur serveur" });
    }
  }

  async declineAssigned(req, res) {
    try {
      if (!req.user?._id) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      if (req.user.role !== "INSPECTOR") {
        return res.status(403).json({ message: "Acces reserve aux inspecteurs" });
      }

      const urgence = await urgenceService.declineAssignedUrgence({
        urgenceId: req.params.id,
        inspectorUserId: req.user._id,
      });

      return res.status(200).json({ emergency: urgence });
    } catch (err) {
      console.error("declineAssigned:", err);
      return res.status(400).json({ message: err.message || "Erreur serveur" });
    }
  }

  async validateAndArchive(req, res) {
    try {
      if (!req.user?.role || !["ADMIN", "AGENT"].includes(req.user.role)) {
        return res.status(403).json({ message: "Access forbidden" });
      }

      const urgence = await urgenceService.validateAndArchiveCompletedUrgence({
        urgenceId: req.params.id,
        adminValidationNote: req.body?.adminValidationNote,
      });

      return res.status(200).json({
        message: "Urgence validee et archivee (position conservee)",
        urgence,
      });
    } catch (err) {
      console.error("validateAndArchive:", err);
      return res.status(400).json({ message: err.message || "Erreur serveur" });
    }
  }

  async removeAttachment(req, res) {
    try {
      const { urgenceId, fileId } = req.params;
      const urgence = await urgenceService.removeAttachment(urgenceId, fileId);

      res.json({
        success: true,
        message: "Fichier supprime",
        urgence,
      });
    } catch (error) {
      console.error("removeAttachment:", error);
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  async getEmergencyWithFiles(req, res) {
    try {
      const urgenceId = req.params.id;
      const urgence = await urgenceService.getUrgenceWithFiles(urgenceId);

      res.json({
        success: true,
        urgence,
      });
    } catch (error) {
      console.error("getEmergencyWithFiles:", error);
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  async getPatrolTrack(req, res) {
    try {
      if (!req.user?.role || !["ADMIN", "AGENT"].includes(req.user.role)) {
        return res.status(403).json({ message: "Access forbidden" });
      }

      const data = await urgenceService.getUrgencePatrolTrack(req.params.id);
      if (data?.urgence && Array.isArray(data.urgence.attachments)) {
        data.urgence.attachments = fileService.formatFilesForClient(
          data.urgence.attachments,
          req
        );
      }
      return res.status(200).json(data);
    } catch (err) {
      console.error("getPatrolTrack:", err);
      return res.status(400).json({ message: err.message || "Erreur serveur" });
    }
  }

  async runDedupNow(req, res) {
    try {
      if (!req.user?.role || !["ADMIN", "AGENT"].includes(req.user.role)) {
        return res.status(403).json({ message: "Access forbidden" });
      }

      const stats = await deduplicateUrgencesByPosition();
      return res.status(200).json({
        message: "Deduplication executee",
        stats,
      });
    } catch (err) {
      console.error("runDedupNow:", err);
      return res.status(500).json({ message: "Erreur serveur" });
    }
  }
}

module.exports = new UrgenceController();
