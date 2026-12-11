const { Markup } = require("telegraf");

function videoTemplateKeyboard(templates) {
  const buttons = templates.map((template) => [
    Markup.button.callback(`📄 ${template.name}`, `video:template:${template.id}`)
  ]);

  buttons.push([Markup.button.callback("❌ Отмена", "action:cancel")]);

  return Markup.inlineKeyboard(buttons);
}

function videoQueueKeyboard() {
  return Markup.inlineKeyboard([[Markup.button.callback("❌ Остановить очередь", "video:queue:cancel")]]);
}

function videoQueueFinishedKeyboard() {
  return Markup.inlineKeyboard([
    [Markup.button.callback("🎬 Обработать ещё", "video:process")],
    [Markup.button.callback("🏠 Главное меню", "action:menu")]
  ]);
}

module.exports = {
  videoTemplateKeyboard,
  videoQueueKeyboard,
  videoQueueFinishedKeyboard
};
