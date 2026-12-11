const { Markup } = require("telegraf");

function templateTypeKeyboard() {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback("⬛ Квадратное", "template:type:square"),
      Markup.button.callback("🔵 Кружок", "template:type:circle")
    ],
    [Markup.button.callback("❌ Отмена", "action:cancel")]
  ]);
}

function watermarkPositionKeyboard() {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback("↖️ Слева сверху", "template:position:top-left"),
      Markup.button.callback("↗️ Справа сверху", "template:position:top-right")
    ],
    [Markup.button.callback("⏺️ По центру", "template:position:center")],
    [
      Markup.button.callback("↙️ Слева снизу", "template:position:bottom-left"),
      Markup.button.callback("↘️ Справа снизу", "template:position:bottom-right")
    ],
    [Markup.button.callback("⬅️ Назад", "template:back:type"), Markup.button.callback("❌ Отмена", "action:cancel")]
  ]);
}

function templateListKeyboard(templates) {
  const buttons = templates.map((template) => [
    Markup.button.callback(`📄 ${template.name}`, `template:select:${template.id}`)
  ]);

  buttons.push([Markup.button.callback("🎨 Создать шаблон", "template:create")]);

  buttons.push([Markup.button.callback("⬅️ Главное меню", "action:menu")]);

  return Markup.inlineKeyboard(buttons);
}

function templateActionsKeyboard(templateId) {
  return Markup.inlineKeyboard([
    [Markup.button.callback("🎬 Использовать", `template:use:${templateId}`)],
    [
      Markup.button.callback("✏️ Изменить", `template:edit:${templateId}`),
      Markup.button.callback("🗑️ Удалить", `template:delete:${templateId}`)
    ],
    [Markup.button.callback("⬅️ К шаблонам", "template:list")]
  ]);
}

function deleteTemplateKeyboard(templateId) {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback("✅ Да, удалить", `template:delete-confirm:${templateId}`),
      Markup.button.callback("❌ Нет", `template:select:${templateId}`)
    ]
  ]);
}

function templateEditKeyboard(templateId) {
  return Markup.inlineKeyboard([
    [Markup.button.callback("🎬 Тип видео", `template:edit:type:${templateId}`)],
    [Markup.button.callback("💧 Watermark", `template:edit:watermark:${templateId}`)],
    [Markup.button.callback("📍 Положение", `template:edit:position:${templateId}`)],
    [Markup.button.callback("🔆 Прозрачность", `template:edit:opacity:${templateId}`)],
    [Markup.button.callback("🔤 Размер шрифта", `template:edit:font-size:${templateId}`)],
    [Markup.button.callback("🏷️ Название", `template:edit:name:${templateId}`)],
    [Markup.button.callback("⬅️ К шаблону", `template:select:${templateId}`)]
  ]);
}

function templateEditTypeKeyboard(templateId) {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback("⬛ Квадратное", `template:edit:type:square:${templateId}`),
      Markup.button.callback("🔵 Кружок", `template:edit:type:circle:${templateId}`)
    ],
    [Markup.button.callback("⬅️ Назад", `template:edit:${templateId}`)]
  ]);
}

module.exports = {
  templateTypeKeyboard,
  watermarkPositionKeyboard,
  templateListKeyboard,
  templateActionsKeyboard,
  deleteTemplateKeyboard,
  templateEditKeyboard,
  templateEditTypeKeyboard
};
