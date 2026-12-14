
import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import Document from "../models/Document.js";
import AccessRequest from "../models/AccessRequest.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

const uploadDir = path.resolve("uploads");
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_")}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = [".pdf", ".doc", ".docx", ".ppt", ".pptx"];
    const extension = path.extname(file.originalname).toLowerCase();

    if (allowed.includes(extension)) {
      cb(null, true);
    } else {
      cb(new Error("File type not allowed"));
    }
  },
});

// Get all documents
router.get("/", protect, async (req, res) => {
  try {
    const documents = await Document.find()
      .select("-filePath")
      .populate("uploadedBy", "name");

    res.json(documents);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Upload document (Admin only)
router.post(
  "/upload",
  protect,
  adminOnly,
  upload.single("document"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "Select a valid document" });
      }

   const document = await Document.create({
  title: req.body.title,
  description: req.body.description,
  fileName: req.file.originalname,
  filePath: req.file.filename,
  fileType: req.file.mimetype,
  fileSize: req.file.size,
  uploadedBy: req.user._id,
});
      res.status(201).json(document);
    } catch (error) {
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      res.status(500).json({ message: error.message });
    }
  }
);

// Request document access
router.post("/:id/request-access", protect, async (req, res) => {
  try {
    if (req.user.role !== "user") {
      return res.status(403).json({
        message: "Only users can request document access",
      });
    }

    const document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({ message: "Document not found" });
    }

    const existingRequest = await AccessRequest.findOne({
      user: req.user._id,
      document: document._id,
    });

    if (existingRequest) {
      return res.status(400).json({
        message: `You already have a ${existingRequest.status} request`,
      });
    }

    const accessRequest = await AccessRequest.create({
      user: req.user._id,
      document: document._id,
      status: "pending",
    });

    res.status(201).json({
      message: "Access request submitted successfully",
      accessRequest,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        message: "You have already requested access",
      });
    }

    res.status(500).json({ message: error.message });
  }
});

// Secure document download
router.get("/:id/download", protect, async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({ message: "Document not found" });
    }

    if (req.user.role !== "admin") {
      const approved = await AccessRequest.findOne({
        user: req.user._id,
        document: document._id,
        status: "approved",
      });

      if (!approved) {
        return res.status(403).json({
          message: "Access has not been approved",
        });
      }
    }

    const filePath = path.join(uploadDir, path.basename(document.filePath));

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: "File missing" });
    }

    res.download(filePath, document.fileName);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete document (Admin only)
router.delete("/:id", protect, adminOnly, async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({ message: "Document not found" });
    }

    const filePath = path.join(uploadDir, path.basename(document.filePath));

    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    await AccessRequest.deleteMany({ document: document._id });
    await document.deleteOne();

    res.json({ message: "Document deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
