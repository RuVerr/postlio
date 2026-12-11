const { spawn } = require("child_process");
const fs = require("fs/promises");
const path = require("path");
const sharp = require("sharp");

const VIDEO_SIZE = 640;
const WATERMARK_MARGIN = 20;

function escapeXml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function calculateWatermarkSize(text, fontSize) {
  const estimatedTextWidth = Math.ceil(text.length * fontSize * 0.65);

  const width = Math.max(estimatedTextWidth + 20, fontSize + 20);

  const height = Math.ceil(fontSize * 1.5);

  return {
    width,
    height
  };
}

function getOverlayPosition(position) {
  const margin = WATERMARK_MARGIN;

  const positions = {
    "top-left": `x=${margin}:y=${margin}`,

    "top-right": `x=main_w-overlay_w-${margin}:y=${margin}`,

    center: `x=(main_w-overlay_w)/2:y=(main_h-overlay_h)/2`,

    "bottom-left": `x=${margin}:y=main_h-overlay_h-${margin}`,

    "bottom-right": `x=main_w-overlay_w-${margin}:y=main_h-overlay_h-${margin}`
  };

  return positions[position];
}

async function createWatermarkImage(watermark, outputPath) {
  const text = escapeXml(watermark.text);

  const fontSize = Number(watermark.fontSize);

  const opacity = Number(watermark.opacity) / 100;

  const { width, height } = calculateWatermarkSize(watermark.text, fontSize);

  const svg = `
    <svg
      width="${width}"
      height="${height}"
      xmlns="http://www.w3.org/2000/svg"
    >
      <text
        x="10"
        y="${fontSize}"
        font-family="Arial, Helvetica, sans-serif"
        font-size="${fontSize}px"
        font-weight="400"
        fill="white"
        fill-opacity="${opacity}"
      >${text}</text>
    </svg>
  `;

  await sharp(Buffer.from(svg)).png().toFile(outputPath);

  return {
    width,
    height
  };
}

function buildVideoFilter(template, watermarkSize) {
  const cropAndScale = `crop=min(iw\\,ih):min(iw\\,ih),scale=${VIDEO_SIZE}:${VIDEO_SIZE}`;

  const overlayPosition = getOverlayPosition(template.watermark.position);

  const overlay = `overlay=${overlayPosition}`;

  return [cropAndScale, overlay].join(",");
}

async function processVideo(inputPath, outputPath, template) {
  const jobDir = path.dirname(outputPath);

  const watermarkPath = path.join(jobDir, "watermark.png");

  try {
    const watermarkSize = await createWatermarkImage(template.watermark, watermarkPath);

    const videoFilter = buildVideoFilter(template, watermarkSize);

    await runFFmpeg(inputPath, watermarkPath, outputPath, videoFilter);
  } finally {
    await fs.rm(watermarkPath, {
      force: true
    });
  }
}

function runFFmpeg(inputPath, watermarkPath, outputPath, videoFilter) {
  return new Promise((resolve, reject) => {
    const ffmpeg = spawn("ffmpeg", [
      "-i",
      inputPath,

      "-i",
      watermarkPath,

      "-filter_complex",
      `[0:v]${videoFilter}[v]`,

      // Видео
      "-map",
      "[v]",

      // Аудио из исходного видео
      "-map",
      "0:a?",

      "-c:v",
      "libx264",

      "-preset",
      "veryfast",

      "-pix_fmt",
      "yuv420p",

      // Аудио
      "-c:a",
      "aac",

      "-b:a",
      "128k",

      "-movflags",
      "+faststart",

      "-y",
      outputPath
    ]);

    let stderr = "";

    ffmpeg.stderr.on("data", (data) => {
      stderr += data.toString();
    });

    ffmpeg.on("error", (error) => {
      reject(error);
    });

    ffmpeg.on("close", (code) => {
      if (code === 0) {
        resolve();
        return;
      }

      const error = new Error(`FFmpeg завершился с кодом ${code}`);

      error.ffmpegOutput = stderr;

      reject(error);
    });
  });
}

module.exports = {
  processVideo,
  buildVideoFilter
};
