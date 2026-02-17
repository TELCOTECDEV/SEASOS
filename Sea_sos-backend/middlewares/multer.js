const path = require("path");
const multer = require("multer");

// Keep uploads in memory before persisting in fileService.
const storage = multer.memoryStorage();

const extensionToMime = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".heic": "image/heic",
  ".heif": "image/heif",
  ".mp4": "video/mp4",
  ".mov": "video/quicktime",
  ".m4v": "video/mp4",
  ".pdf": "application/pdf",
};

const allowedMimes = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/heic",
  "image/heif",
  "video/mp4",
  "video/quicktime",
  "application/pdf",
]);

function normalizeMimeType(file = {}) {
  const raw = String(file.mimetype || "").toLowerCase().trim();
  if (raw && raw !== "application/octet-stream") {
    return raw;
  }

  const ext = path.extname(String(file.originalname || "")).toLowerCase();
  return extensionToMime[ext] || raw || "application/octet-stream";
}

const fileFilter = (req, file, cb) => {
  const normalizedMime = normalizeMimeType(file);
  file.mimetype = normalizedMime;

  console.log("File received:");
  console.log("  Name:", file.originalname);
  console.log("  MIME:", normalizedMime);
  console.log("  Size:", file.size != null ? `${file.size} bytes` : "streaming");

  if (allowedMimes.has(normalizedMime)) {
    cb(null, true);
    return;
  }

  cb(new Error(`Type de fichier non autorise: ${normalizedMime}`));
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
});

module.exports = upload;
