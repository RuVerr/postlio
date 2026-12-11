const fs = require("fs/promises");
const path = require("path");

const { getJobDir, getInputPath, getOutputPath } = require("../utils/paths");

const { generateId, removeDirectory } = require("../utils/helpers");

const { processVideo } = require("../processors/ffmpegProcessor");

async function downloadTelegramVideo(bot, fileId, inputPath) {
  const fileUrl = await bot.telegram.getFileLink(fileId);

  const response = await fetch(fileUrl.href);

  if (!response.ok) {
    throw new Error(`Не удалось скачать видео: ${response.status}`);
  }

  const buffer = Buffer.from(await response.arrayBuffer());

  await fs.writeFile(inputPath, buffer);
}

async function processTelegramVideo(bot, userId, fileId, template) {
  const jobId = generateId();

  const jobDir = getJobDir(userId, jobId);

  const inputPath = getInputPath(userId, jobId);

  const outputPath = getOutputPath(userId, jobId);

  try {
    await fs.mkdir(jobDir, {
      recursive: true
    });

    await downloadTelegramVideo(bot, fileId, inputPath);

    await processVideo(inputPath, outputPath, template);

    return {
      jobId,
      outputPath
    };
  } catch (error) {
    await removeDirectory(jobDir);

    throw error;
  }
}

async function cleanupVideoJob(userId, jobId) {
  const jobDir = getJobDir(userId, jobId);

  await removeDirectory(jobDir);
}

async function videoExists(outputPath) {
  try {
    await fs.access(outputPath);

    return true;
  } catch {
    return false;
  }
}

module.exports = {
  downloadTelegramVideo,
  processTelegramVideo,
  cleanupVideoJob,
  videoExists
};
