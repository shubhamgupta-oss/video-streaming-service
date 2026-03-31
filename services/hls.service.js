import ffmpeg from "fluent-ffmpeg";
import ffmpegPath from "ffmpeg-static";
import fs from "fs";
import path from "path";

ffmpeg.setFfmpegPath(ffmpegPath);

/**
 * Convert video to HLS format with multiple quality levels
 * @param {string} input - Input video file path
 * @param {string} outputDir - Output directory for HLS files
 * @param {Object} options - Conversion options
 * @returns {Promise}
 */
export const convertToHLS = (input, outputDir, options = {}) => {
  return new Promise((resolve, reject) => {
    try {
      const fullOutputDir = path.resolve(outputDir);
      
      if (!fs.existsSync(input)) {
        return reject(new Error(`Input file not found: ${input}`));
      }

      if (!fs.existsSync(fullOutputDir)) {
        fs.mkdirSync(fullOutputDir, { recursive: true });
      }

      const {
        segmentTime = 6,
        bitrate = "3000k",
        resolution = "1920x1080",
        gopSize = 60,
        hlsListSize = 0,
      } = options;

      ffmpeg(input)
        .addOptions([
          `-vf scale=${resolution}`,
          `-c:v libx264`,
          `-c:a aac`,
          `-profile:v main`,
          `-b:v ${bitrate}`,
          `-hls_time ${segmentTime}`,
          `-hls_list_size ${hlsListSize}`,
          `-g ${gopSize}`,
          `-sc_threshold 0`,
          `-f hls`,
        ])
        .output(`${fullOutputDir}/master.m3u8`)
        .on("end", () => resolve({ success: true, outputDir: fullOutputDir }))
        .on("error", (err) => reject(new Error(`HLS conversion failed: ${err.message}`)))
        .run();
    } catch (error) {
      reject(new Error(`HLS conversion error: ${error.message}`));
    }
  });
};

/**
 * Convert video to HLS with multiple quality levels (adaptive bitrate)
 * @param {string} input - Input video file path
 * @param {string} outputDir - Output directory for HLS files
 * @returns {Promise}
 */
export const convertToAdaptiveHLS = (input, outputDir) => {
  return new Promise((resolve, reject) => {
    try {
      const fullOutputDir = path.resolve(outputDir);

      if (!fs.existsSync(input)) {
        return reject(new Error(`Input file not found: ${input}`));
      }

      if (!fs.existsSync(fullOutputDir)) {
        fs.mkdirSync(fullOutputDir, { recursive: true });
      }

      const qualities = [
        { name: "360p", resolution: "640x360", bitrate: "800k" },
        { name: "720p", resolution: "1280x720", bitrate: "2500k" },
        { name: "1080p", resolution: "1920x1080", bitrate: "5000k" },
      ];

      let completed = 0;
      const results = {};

      qualities.forEach((quality) => {
        ffmpeg(input)
          .addOptions([
            `-vf scale=${quality.resolution}`,
            `-c:v libx264`,
            `-c:a aac`,
            `-profile:v main`,
            `-b:v ${quality.bitrate}`,
            `-hls_time 6`,
            `-hls_list_size 0`,
            `-g 60`,
            `-sc_threshold 0`,
            `-f hls`,
          ])
          .output(`${fullOutputDir}/${quality.name}/master.m3u8`)
          .on("end", () => {
            completed++;
            results[quality.name] = { success: true, path: `${quality.name}/master.m3u8` };
            
            if (completed === qualities.length) {
              resolve({
                success: true,
                outputDir: fullOutputDir,
                qualities: results,
              });
            }
          })
          .on("error", (err) => {
            reject(new Error(`Adaptive HLS conversion failed for ${quality.name}: ${err.message}`));
          })
          .run();
      });
    } catch (error) {
      reject(new Error(`Adaptive HLS conversion error: ${error.message}`));
    }
  });
};

export const convertToDASH = (input, outputDir) => {
  return new Promise((resolve, reject) => {
    const fullOutputDir = path.resolve(outputDir);

    if (!fs.existsSync(fullOutputDir)) {
      fs.mkdirSync(fullOutputDir, { recursive: true });
    }

    ffmpeg(input)
      .addOptions([
        "-map 0:v:0",
        "-map 0:a:0",
        "-c:v libx264",
        "-c:a aac",
        "-profile:v main",
        "-bf 1",
        "-keyint_min 60",
        "-g 60",
        "-sc_threshold 0",
        "-b:v 3000k",
        "-f dash",
        "-seg_duration 6",
        "-use_timeline 1",
        "-use_template 1",
        "-init_seg_name init-$RepresentationID$.m4s",
        "-media_seg_name chunk-$RepresentationID$-$Number%05d$.m4s",
      ])
      .output(`${fullOutputDir}/manifest.mpd`)
      .on("end", () => resolve())
      .on("error", err => reject(err))
      .run();
  });
};
