import multer from "multer";
import crypto from "crypto";
import path from "path";

import { ApiError } from "../utils/ApiError.js";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "./public/temp");
  },

  filename: function (req, file, cb) {
    const uniqueName = crypto.randomBytes(16).toString("hex");
    const ext = path.extname(file.originalname).toLowerCase();

    cb(null, `${uniqueName}${ext}`);
  },
});

export const upload = multer({
  storage,

  // 2 MB is plenty for an avatar
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },

  fileFilter: (req, file, cb) => {
    if (!ALLOWED_TYPES.includes(file.mimetype)) {
      return cb(new ApiError(400, "Avatar must be a JPG, PNG, WEBP or GIF image"));
    }

    cb(null, true);
  },
});
