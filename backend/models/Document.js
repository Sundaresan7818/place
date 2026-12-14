
import mongoose from "mongoose";

const documentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String },

    fileName: { type: String, required: true },
    filePath: { type: String, required: true },

    // New file information
    fileType: { type: String, required: true },
    fileSize: { type: Number, required: true },

    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model("Document", documentSchema);
