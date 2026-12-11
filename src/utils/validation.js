const ALLOWED_VIDEO_TYPES = ["square", "circle"];

const ALLOWED_POSITIONS = ["top-left", "top-right", "center", "bottom-left", "bottom-right"];

const MIN_OPACITY = 0;
const MAX_OPACITY = 100;

const MIN_FONT_SIZE = 8;
const MAX_FONT_SIZE = 200;

const MIN_NAME_LENGTH = 1;
const MAX_NAME_LENGTH = 50;

const MIN_WATERMARK_LENGTH = 1;
const MAX_WATERMARK_LENGTH = 100;

const MAX_VIDEO_SIZE = 6 * 1024 * 1024;


function validateVideoType(type) {
  return ALLOWED_VIDEO_TYPES.includes(type);
}

function validatePosition(position) {
  return ALLOWED_POSITIONS.includes(position);
}

function validateOpacity(opacity) {
  const value = Number(opacity);

  return Number.isFinite(value) && value >= MIN_OPACITY && value <= MAX_OPACITY;
}

function validateFontSize(fontSize) {
  const value = Number(fontSize);

  return Number.isFinite(value) && value >= MIN_FONT_SIZE && value <= MAX_FONT_SIZE;
}

function validateTemplateName(name) {
  if (typeof name !== "string") {
    return false;
  }

  const trimmedName = name.trim();

  return trimmedName.length >= MIN_NAME_LENGTH && trimmedName.length <= MAX_NAME_LENGTH;
}

function validateWatermarkText(text) {
  if (typeof text !== "string") {
    return false;
  }

  const trimmedText = text.trim();

  return trimmedText.length >= MIN_WATERMARK_LENGTH && trimmedText.length <= MAX_WATERMARK_LENGTH;
}

function validateTemplate(template) {
  if (!template || typeof template !== "object") {
    return false;
  }

  if (!validateTemplateName(template.name)) {
    return false;
  }

  if (!validateVideoType(template.type)) {
    return false;
  }

  if (!template.watermark || typeof template.watermark !== "object") {
    return false;
  }

  if (!validateWatermarkText(template.watermark.text)) {
    return false;
  }

  if (!validatePosition(template.watermark.position)) {
    return false;
  }

  if (!validateOpacity(template.watermark.opacity)) {
    return false;
  }

  if (!validateFontSize(template.watermark.fontSize)) {
    return false;
  }

  return true;
}

module.exports = {
  validateVideoType,
  validatePosition,
  validateOpacity,
  validateFontSize,
  validateTemplateName,
  validateWatermarkText,
  validateTemplate,
  MAX_VIDEO_SIZE
};
