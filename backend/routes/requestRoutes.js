import express from "express";
import AccessRequest from "../models/AccessRequest.js";
import Document from "../models/Document.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

// User requests document access
router.post("/:documentId", protect, async (req, res) => {
  try {
    if (req.user.role === "admin") {
      return res.status(400).json({ message: "Admin already has access" });
    }

    const document = await Document.findById(req.params.documentId);

    if (!document) {
      return res.status(404).json({ message: "Document not found" });
    }

    const existing = await AccessRequest.findOne({
      user: req.user._id,
      document: document._id,
    });

    if (existing) {
      return res.status(409).json({
        message: `Request already ${existing.status}`,
      });
    }

    const request = await AccessRequest.create({
      user: req.user._id,
      document: document._id,
    });

    res.status(201).json(request);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// User views their requests
router.get("/my", protect, async (req, res) => {
  try {
    const requests = await AccessRequest.find({
      user: req.user._id,
    }).populate("document", "title description");

    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Admin views all requests
router.get("/", protect, adminOnly, async (req, res) => {
  try {
    const requests = await AccessRequest.find()
      .populate("user", "name email")
      .populate("document", "title");

    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Admin approves or rejects
router.patch("/:id", protect, adminOnly, async (req, res) => {
  try {
    const { status } = req.body;

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const request = await AccessRequest.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    );

    if (!request) {
      return res.status(404).json({ message: "Request not found" });
    }

    res.json(request);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;