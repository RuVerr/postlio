const fs = require("fs/promises");
const { randomUUID } = require("crypto");

async function removeDirectory(directoryPath) {
  await fs.rm(directoryPath, {
    recursive: true,
    force: true
  });
}

function generateId() {
  return randomUUID();
}

function normalizeText(text) {
  return text.trim().replace(/\s+/g, " ");
}

function sleep(milliseconds) {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

module.exports = {
  removeDirectory,
  generateId,
  normalizeText,
  sleep
};
