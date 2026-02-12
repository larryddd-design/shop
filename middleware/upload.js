// middleware/upload.js
const multer = require("multer");
const path = require("path");

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const multerInstance = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB per file
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"), false);
    }
  },
});

// Export configured methods
module.exports = {
  single: multerInstance.single("image"), // for single-file routes if needed
  array: (fieldName = "images", maxCount = 5) =>
    multerInstance.array(fieldName, maxCount),
  fields: multerInstance.fields, // if needed later
  none: multerInstance.none,
  any: multerInstance.any,
};
