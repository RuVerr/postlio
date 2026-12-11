const fs = require("fs/promises");
const path = require("path");

const templatesPath = path.join(__dirname, "../../data/templates.json");

async function ensureStorage() {
  try {
    await fs.access(templatesPath);
  } catch {
    await fs.mkdir(path.dirname(templatesPath), {
      recursive: true
    });

    await fs.writeFile(templatesPath, JSON.stringify({}, null, 2), "utf-8");
  }
}

async function readTemplates() {
  await ensureStorage();

  const data = await fs.readFile(templatesPath, "utf-8");

  if (!data.trim()) {
    return {};
  }

  return JSON.parse(data);
}

async function writeTemplates(templates) {
  await ensureStorage();

  await fs.writeFile(templatesPath, JSON.stringify(templates, null, 2), "utf-8");
}

async function getUserTemplates(userId) {
  const templates = await readTemplates();

  return templates[String(userId)] || [];
}

async function saveUserTemplates(userId, userTemplates) {
  const templates = await readTemplates();

  templates[String(userId)] = userTemplates;

  await writeTemplates(templates);
}

module.exports = {
  readTemplates,
  writeTemplates,
  getUserTemplates,
  saveUserTemplates
};
