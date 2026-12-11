const { Markup } = require("telegraf");

function mainKeyboard() {
  return Markup.inlineKeyboard([
    [Markup.button.callback("🎨 Создать шаблон", "template:create")],
    [Markup.button.callback("📋 Мои шаблоны", "template:list")],
    [Markup.button.callback("🎬 Обработать видео", "video:process")],
    [Markup.button.callback("❌ Отмена", "action:cancel")]
  ]);
}

module.exports = {
  mainKeyboard
};
