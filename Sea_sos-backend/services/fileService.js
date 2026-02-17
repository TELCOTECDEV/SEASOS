// services/fileService.js - CORRIGÉ ET COMPLET

const fs = require('fs').promises;
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const File = require('../modules/files/file.model'); // ✅ Adapter le chemin selon ta structure

class FileService {
  constructor() {
    this.uploadsDir = path.join(__dirname, '../uploads');
    this.urgenceDir = path.join(this.uploadsDir, 'urgences');
    this.bateauDir = path.join(this.uploadsDir, 'bateaux'); // ✅ Définir this.bateauDir
  }

  // ============================================
  // 📁 INITIALISER LES DOSSIERS
  // ============================================
  async initializeDirectories() {
    try {
      await fs.mkdir(this.urgenceDir, { recursive: true });
      await fs.mkdir(this.bateauDir, { recursive: true });
      console.log('✅ Répertoires de fichiers créés');
      console.log(`   Urgences: ${this.urgenceDir}`);
      console.log(`   Bateaux: ${this.bateauDir}`);
    } catch (error) {
      console.error('❌ Erreur création répertoires:', error);
      throw error;
    }
  }

  // ============================================
  // 🔍 DÉTERMINER LE TYPE DE FICHIER
  // ============================================
  getFileType(mimeType) {
    if (mimeType.startsWith('image/')) return 'image';
    if (mimeType.startsWith('video/')) return 'video';
    if (mimeType === 'application/pdf') return 'pdf';
    return 'document';
  }

  formatBytes(bytes = 0) {
    const size = Number(bytes) || 0;
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
    return `${(size / 1024 / 1024).toFixed(2)} MB`;
  }

  buildPublicUrl(filePath, req = null) {
    if (!filePath) return null;
    const normalizedPath = String(filePath).startsWith('/')
      ? String(filePath)
      : `/${String(filePath)}`;
    if (/^https?:\/\//i.test(normalizedPath)) return normalizedPath;

    const forwardedProto = req?.headers?.['x-forwarded-proto'];
    const protocol = forwardedProto || req?.protocol || 'http';
    const host = req?.get ? req.get('host') : null;
    if (host) return `${protocol}://${host}${normalizedPath}`;

    const envBase = String(process.env.BACKEND_PUBLIC_URL || '').trim();
    if (envBase) return `${envBase.replace(/\/$/, '')}${normalizedPath}`;
    return normalizedPath;
  }

  getStyleVariant(fileRecord = {}) {
    const type = (fileRecord.fileType || this.getFileType(fileRecord.mimeType || '') || 'document').toLowerCase();
    if (type === 'pdf') return 'danger';
    if (type === 'image') return 'info';
    if (type === 'video') return 'warning';
    return 'secondary';
  }

  formatFileForClient(fileRecord, req = null) {
    if (!fileRecord) return null;
    const raw = typeof fileRecord.toObject === 'function' ? fileRecord.toObject() : fileRecord;
    const url = this.buildPublicUrl(raw.path, req);
    return {
      ...raw,
      url,
      fileUrl: url,
      sizeHuman: this.formatBytes(raw.fileSize),
      styleVariant: this.getStyleVariant(raw),
    };
  }

  formatFilesForClient(files = [], req = null) {
    return (files || []).map((file) => this.formatFileForClient(file, req)).filter(Boolean);
  }

  // ============================================
  // 💾 SAUVEGARDER UN FICHIER URGENCE
  // ============================================
  async saveUrgenceFile(file, urgenceId, description = '') {
    try {
      console.log('📁 Sauvegarde fichier urgence:');
      console.log('   Original name:', file.originalname);
      console.log('   MIME type:', file.mimetype);
      console.log('   Size:', file.size);

      // ✅ Valider le fichier
      if (!file || !file.buffer) {
        throw new Error('Fichier invalide');
      }

      const fileType = this.getFileType(file.mimetype);
      const filename = `${urgenceId}_${uuidv4()}_${file.originalname}`;
      const filepath = path.join(this.urgenceDir, filename);

      // ✅ Sauvegarder le fichier physique
      await fs.writeFile(filepath, file.buffer);
      console.log(`✅ Fichier physique sauvegardé: ${filepath}`);

      // ✅ Créer l'enregistrement en base de données
      const fileRecord = new File({
        filename: filename,
        originalName: file.originalname,
        path: `/uploads/urgences/${filename}`,
        fileType: fileType,
        fileSize: file.size,
        mimeType: file.mimetype,
        description: description,
        relatedTo: 'urgence',
        relatedId: urgenceId,
        uploadedAt: new Date(),
      });

      await fileRecord.save();
      console.log(`✅ Enregistrement BD créé: ${fileRecord._id}`);

      return fileRecord;
    } catch (error) {
      console.error('❌ Erreur sauvegarde fichier urgence:', error);
      throw error;
    }
  }

  // ============================================
  // 💾 SAUVEGARDER UN FICHIER BATEAU
  // ============================================
  async saveBateauFile(file, bateauId, description = '') {
    try {
      console.log('📁 Sauvegarde fichier bateau:');
      console.log('   Original name:', file.originalname);
      console.log('   MIME type:', file.mimetype);
      console.log('   Size:', file.size);

      // ✅ Valider le fichier
      if (!file || !file.buffer) {
        throw new Error('Fichier invalide');
      }

      // ✅ Générer un nom unique (utiliser this.bateauDir)
      const fileExtension = path.extname(file.originalname);
      const fileNameWithoutExt = path.basename(
        file.originalname,
        fileExtension
      );
      const uniqueName = `${fileNameWithoutExt}_${Date.now()}${fileExtension}`;

      // ✅ Chemin complet (utiliser this.bateauDir)
      const filePath = path.join(this.bateauDir, uniqueName);

      // ✅ Sauvegarder le fichier physique
      await fs.writeFile(filePath, file.buffer);
      console.log(`✅ Fichier physique sauvegardé: ${filePath}`);

      // ✅ Créer un enregistrement en base de données
      const fileType = this.getFileType(file.mimetype); // ✅ Utiliser this.getFileType()
      const fileRecord = new File({
        filename: uniqueName,
        originalName: file.originalname,
        path: `/uploads/bateaux/${uniqueName}`,
        fileType: fileType, // ✅ Appeler la méthode
        fileSize: file.size,
        mimeType: file.mimetype,
        description: description,
        relatedTo: 'bateau',
        relatedId: bateauId,
        uploadedAt: new Date(),
      });

      await fileRecord.save();
      console.log(`✅ Enregistrement BD créé: ${fileRecord._id}`);

      return fileRecord;
    } catch (error) {
      console.error('❌ Erreur sauvegarde fichier bateau:', error);
      throw error;
    }
  }

  // ============================================
  // 📋 RÉCUPÉRER LES FICHIERS D'UNE URGENCE
  // ============================================
  async getUrgenceFiles(urgenceId) {
    try {
      const files = await File.find({
        relatedTo: 'urgence',
        relatedId: urgenceId,
      }).sort({ uploadedAt: -1 });

      console.log(`✅ ${files.length} fichiers urgence trouvés`);
      return files;
    } catch (error) {
      console.error('❌ Erreur récupération fichiers urgence:', error);
      throw error;
    }
  }

  // ============================================
  // 📋 RÉCUPÉRER LES FICHIERS D'UN BATEAU
  // ============================================
  async getBateauFiles(bateauId) {
    try {
      const files = await File.find({
        relatedTo: 'bateau',
        relatedId: bateauId,
      }).sort({ uploadedAt: -1 });

      console.log(`✅ ${files.length} fichiers bateau trouvés`);
      return files;
    } catch (error) {
      console.error('❌ Erreur récupération fichiers bateau:', error);
      throw error;
    }
  }

  // ============================================
  // 🗑️ SUPPRIMER UN FICHIER
  // ============================================
  async deleteFile(fileId) {
    try {
      console.log(`🗑️ Suppression fichier: ${fileId}`);

      const fileRecord = await File.findById(fileId);

      if (!fileRecord) {
        throw new Error('Fichier non trouvé en base de données');
      }

      // ✅ Supprimer le fichier physique
      const fullPath = path.join(__dirname, '..', fileRecord.path);
      try {
        await fs.unlink(fullPath);
        console.log(`✅ Fichier physique supprimé: ${fullPath}`);
      } catch (fsError) {
        console.warn(
          `⚠️ Fichier physique non trouvé: ${fullPath} (${fsError.message})`
        );
        // Ne pas lever d'erreur, continuer
      }

      // ✅ Supprimer l'enregistrement en base
      await File.findByIdAndDelete(fileId);
      console.log(`✅ Enregistrement BD supprimé: ${fileId}`);

      return true;
    } catch (error) {
      console.error('❌ Erreur suppression fichier:', error);
      throw error;
    }
  }

  // ============================================
  // 📊 OBTENIR L'ESPACE DISQUE UTILISÉ
  // ============================================
  async getDiskUsage() {
    try {
      const urgenceFiles = await fs.readdir(this.urgenceDir);
      const bateauFiles = await fs.readdir(this.bateauDir);

      const getSize = async (dir) => {
        let size = 0;
        const files = await fs.readdir(dir);
        for (const file of files) {
          const filePath = path.join(dir, file);
          const stats = await fs.stat(filePath);
          size += stats.size;
        }
        return size;
      };

      const urgenceSize = await getSize(this.urgenceDir);
      const bateauSize = await getSize(this.bateauDir);

      return {
        urgences: {
          count: urgenceFiles.length,
          size: urgenceSize,
          sizeHuman: `${(urgenceSize / 1024 / 1024).toFixed(2)} MB`,
        },
        bateaux: {
          count: bateauFiles.length,
          size: bateauSize,
          sizeHuman: `${(bateauSize / 1024 / 1024).toFixed(2)} MB`,
        },
        total: {
          size: urgenceSize + bateauSize,
          sizeHuman: `${((urgenceSize + bateauSize) / 1024 / 1024).toFixed(2)} MB`,
        },
      };
    } catch (error) {
      console.error('❌ Erreur calcul espace disque:', error);
      return null;
    }
  }
}

// ✅ EXPORTER L'INSTANCE (singleton)
module.exports = new FileService();
