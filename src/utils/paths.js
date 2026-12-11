const path = require("path");

const ROOT_DIR = path.join(__dirname, "../..");
const TMP_DIR = path.join(ROOT_DIR, "tmp");
const DATA_DIR = path.join(ROOT_DIR, "data");

function getUserTmpDir(userId) {
  return path.join(TMP_DIR, String(userId));
}

function getJobDir(userId, jobId) {
  return path.join(getUserTmpDir(userId), String(jobId));
}

function getInputPath(userId, jobId) {
  return path.join(getJobDir(userId, jobId), "input.mp4");
}

function getOutputPath(userId, jobId) {
  return path.join(getJobDir(userId, jobId), "output.mp4");
}

function getTemplatesPath() {
  return path.join(DATA_DIR, "templates.json");
}

module.exports = {
  ROOT_DIR,
  TMP_DIR,
  DATA_DIR,
  getUserTmpDir,
  getJobDir,
  getInputPath,
  getOutputPath,
  getTemplatesPath
};
