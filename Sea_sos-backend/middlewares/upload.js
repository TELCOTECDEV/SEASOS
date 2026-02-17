const path = require('path');
const multer = require('multer');
// 📁 Dossier où stocker les PDF
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/boats'); // tu peux personnaliser
  },
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + '-' + file.originalname;
    cb(null, uniqueName);
  }
});

// 🧩 Filtre : accepter uniquement les PDF
const fileFilter = (req, file, cb) => {
  if (file.mimetype === 'application/pdf') {
    cb(null, true);
  } else {
    cb(new Error('Seuls les fichiers PDF sont autorisés !'), false);
  }
};

const upload = multer({ storage, fileFilter });

module.exports = upload;
