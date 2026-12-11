const { getUserTemplates, saveUserTemplates } = require("../storage/templateStorage");

const { randomUUID } = require("crypto");

async function getTemplates(userId) {
  return getUserTemplates(userId);
}

async function getTemplateById(userId, templateId) {
  const templates = await getUserTemplates(userId);

  return templates.find((template) => template.id === templateId);
}

async function createTemplate(userId, templateData) {
  const templates = await getUserTemplates(userId);

  const newTemplate = {
    id: randomUUID(),
    name: templateData.name,
    type: templateData.type,
    watermark: {
      text: templateData.watermark.text,
      position: templateData.watermark.position,
      opacity: templateData.watermark.opacity,
      fontSize: templateData.watermark.fontSize
    }
  };

  templates.push(newTemplate);

  await saveUserTemplates(userId, templates);

  return newTemplate;
}

async function updateTemplate(userId, templateId, changes) {
  const templates = await getUserTemplates(userId);

  const templateIndex = templates.findIndex((template) => template.id === templateId);

  if (templateIndex === -1) {
    return null;
  }

  templates[templateIndex] = {
    ...templates[templateIndex],
    ...changes,
    watermark: {
      ...templates[templateIndex].watermark,
      ...(changes.watermark || {})
    }
  };

  await saveUserTemplates(userId, templates);

  return templates[templateIndex];
}

async function deleteTemplate(userId, templateId) {
  const templates = await getUserTemplates(userId);

  const templateIndex = templates.findIndex((template) => template.id === templateId);

  if (templateIndex === -1) {
    return false;
  }

  templates.splice(templateIndex, 1);

  await saveUserTemplates(userId, templates);

  return true;
}

async function templateExists(userId, templateId) {
  const template = await getTemplateById(userId, templateId);

  return Boolean(template);
}

module.exports = {
  getTemplates,
  getTemplateById,
  createTemplate,
  updateTemplate,
  deleteTemplate,
  templateExists
};
