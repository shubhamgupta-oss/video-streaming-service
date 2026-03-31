import mongoose from "mongoose";

const videoSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    sourceUrl: {
      type: String,
      required: true,
    },

    duration: {
      type: Number, // in seconds
      default: 0,
    },

    streams: {
      hls: {
        masterUrl: { type: String },
        qualities: [
          {
            name: String,
            url: String,
            bitrate: String,
            resolution: String,
          },
        ],
        segmentDuration: { type: Number, default: 6 },
        isAdaptive: { type: Boolean, default: false },
      },
      dash: {
        manifestUrl: { type: String },
      },
    },

    conversion: {
      startTime: Date,
      endTime: Date,
      duration: Number, // conversion duration in seconds
    },

    requestedFormats: {
      hls: { type: Boolean, default: true },
      dash: { type: Boolean, default: false },
    },

    status: {
      type: String,
      enum: ["uploaded", "processing", "ready", "failed"],
      default: "uploaded",
    },

    error: {
      type: String,
    },

    fileSize: {
      original: Number,
      hls: Number,
    },

    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model("Video", videoSchema);
