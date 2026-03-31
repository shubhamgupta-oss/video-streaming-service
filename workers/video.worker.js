import { Worker } from "bullmq";
import { redisConfig } from "../config/redis.js";
import { convertToHLS, convertToAdaptiveHLS } from "../services/hls.service.js";
import Video from "../models/video.model.js";
import { connectDB } from "../config/db.js";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { v2 as cloudinary } from "cloudinary";

dotenv.config();
connectDB();

// Cloudinary config
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

/**
 * Upload HLS files to Cloudinary
 * @param {string} videoId - Video ID
 * @param {string} outputDir - Output directory with HLS files
 * @returns {Promise} - Master URL and quality URLs
 */
async function uploadHLSToCloudinary(videoId, outputDir) {
  const files = fs.readdirSync(outputDir);
  console.log("HLS files to upload:", files);

  const segmentUrls = {};
  const qualityUrls = {};

  // Handle adaptive bitrate (multiple quality folders)
  for (const file of files) {
    const filePath = path.join(outputDir, file);
    const stat = fs.statSync(filePath);

    if (stat.isDirectory()) {
      // Process quality folder (e.g., 360p, 720p, 1080p)
      const qualityFiles = fs.readdirSync(filePath);
      let qualitySegments = {};

      for (const qualityFile of qualityFiles) {
        const qualityFilePath = path.join(filePath, qualityFile);
        if (qualityFile.endsWith(".ts")) {
          try {
            const result = await cloudinary.uploader.upload(qualityFilePath, {
              folder: `hls/${videoId}/${file}`,
              resource_type: "video",
            });
            qualitySegments[qualityFile] = result.secure_url;
          } catch (err) {
            console.error(`Failed to upload segment ${qualityFile}:`, err);
          }
        }
      }

      // Process master.m3u8 for quality
      const m3u8Path = path.join(filePath, "master.m3u8");
      if (fs.existsSync(m3u8Path)) {
        let m3u8Content = fs.readFileSync(m3u8Path, "utf8");
        for (const [segment, url] of Object.entries(qualitySegments)) {
          m3u8Content = m3u8Content.replace(segment, url);
        }

        try {
          const m3u8Result = await cloudinary.uploader.upload(
            `data:text/plain;base64,${Buffer.from(m3u8Content).toString("base64")}`,
            {
              folder: `hls/${videoId}/${file}`,
              public_id: "master.m3u8",
              resource_type: "raw",
            }
          );
          qualityUrls[file] = m3u8Result.secure_url;
        } catch (err) {
          console.error(`Failed to upload master.m3u8 for ${file}:`, err);
        }
      }
    } else if (file.endsWith(".ts")) {
      // Handle single bitrate segments
      try {
        const result = await cloudinary.uploader.upload(filePath, {
          folder: `hls/${videoId}`,
          resource_type: "video",
        });
        segmentUrls[file] = result.secure_url;
      } catch (err) {
        console.error(`Failed to upload segment ${file}:`, err);
      }
    }
  }

  // Process main master.m3u8 (if single bitrate)
  const mainM3u8Path = path.join(outputDir, "master.m3u8");
  let masterUrl = null;

  if (fs.existsSync(mainM3u8Path)) {
    let m3u8Content = fs.readFileSync(mainM3u8Path, "utf8");
    for (const [segment, url] of Object.entries(segmentUrls)) {
      m3u8Content = m3u8Content.replace(segment, url);
    }

    try {
      const m3u8Result = await cloudinary.uploader.upload(
        `data:text/plain;base64,${Buffer.from(m3u8Content).toString("base64")}`,
        {
          folder: `hls/${videoId}`,
          public_id: "master.m3u8",
          resource_type: "raw",
        }
      );
      masterUrl = m3u8Result.secure_url;
    } catch (err) {
      console.error("Failed to upload master.m3u8:", err);
    }
  }

  return { masterUrl, qualityUrls };
}

/**
 * Worker for processing video HLS conversion
 */
new Worker(
  "videoQueue",
  async (job) => {
    const { videoId, inputPath, outputDir, useAdaptive = true } = job.data;
    const startTime = Date.now();

    try {
      console.log(`Starting HLS conversion for video ${videoId}`);

      // Update status to processing
      await Video.findByIdAndUpdate(videoId, {
        status: "processing",
        "conversion.startTime": new Date(),
      });

      // Convert to HLS
      let conversionResult;
      if (useAdaptive) {
        console.log("Using adaptive bitrate conversion...");
        conversionResult = await convertToAdaptiveHLS(inputPath, outputDir);
      } else {
        console.log("Using standard HLS conversion...");
        conversionResult = await convertToHLS(inputPath, outputDir);
      }

      console.log("HLS conversion completed:", conversionResult);

      // Upload to Cloudinary
      const { masterUrl, qualityUrls } = await uploadHLSToCloudinary(videoId, outputDir);

      const endTime = Date.now();
      const conversionDuration = Math.floor((endTime - startTime) / 1000);

      // Update video record with HLS URLs
      const updateData = {
        status: "ready",
        "conversion.endTime": new Date(),
        "conversion.duration": conversionDuration,
        "streams.hls.masterUrl": masterUrl,
        "streams.hls.isAdaptive": useAdaptive,
      };

      // Add quality information if adaptive
      if (useAdaptive && Object.keys(qualityUrls).length > 0) {
        updateData["streams.hls.qualities"] = Object.entries(qualityUrls).map(
          ([name, url]) => ({
            name,
            url,
          })
        );
      }

      await Video.findByIdAndUpdate(videoId, updateData);

      console.log(
        `Video ${videoId} processed successfully in ${conversionDuration}s`
      );
      console.log("HLS URLs:", { masterUrl, qualityUrls });

      return {
        success: true,
        videoId,
        masterUrl,
        qualityUrls,
        conversionDuration,
      };
    } catch (error) {
      console.error(`Video processing failed for ${videoId}:`, error);

      // Update video record with error
      await Video.findByIdAndUpdate(videoId, {
        status: "failed",
        error: error.message,
        "conversion.endTime": new Date(),
      });

      throw error;
    } finally {
      // Cleanup temp files
      try {
        if (fs.existsSync(outputDir)) {
          fs.rmSync(outputDir, { recursive: true, force: true });
          console.log(`Cleaned up temporary files for ${videoId}`);
        }
      } catch (cleanupError) {
        console.error("Failed to cleanup temp files:", cleanupError);
      }
    }
  },
  {
    ...redisConfig,
    concurrency: 2, // Process 2 videos at a time
  }
);
