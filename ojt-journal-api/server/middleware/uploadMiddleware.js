const fs = require('fs');
const path = require('path');
const multer = require('multer');

const uploadFolder = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(uploadFolder, { recursive: true });

const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const storage = multer.diskStorage({
  destination: (req, file, callback) => callback(null, uploadFolder),
  filename: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`;
    callback(null, uniqueName);
  },
});

function imageFilter(req, file, callback) {
  if (!allowedTypes.includes(file.mimetype)) {
    const error = new Error('Only JPG, PNG, WEBP, or GIF image files are allowed.');
    error.status = 400;
    return callback(error);
  }
  return callback(null, true);
}

const photoUpload = multer({
  storage,
  fileFilter: imageFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

const logoUpload = multer({
  storage,
  fileFilter: imageFilter,
  limits: { fileSize: 2 * 1024 * 1024 },
});

function removeUploadedFile(filePath) {
  if (!filePath) return;
  const absolutePath = path.join(uploadFolder, path.basename(filePath));
  fs.promises.unlink(absolutePath).catch(() => {});
}

function removeStoredFile(publicPath) {
  if (!publicPath) return;
  const absolutePath = path.join(__dirname, '..', publicPath.replace(/^\/+/, ''));
  fs.promises.unlink(absolutePath).catch(() => {});
}

module.exports = {
  uploadFolder,
  photoUpload,
  logoUpload,
  removeUploadedFile,
  removeStoredFile,
};
