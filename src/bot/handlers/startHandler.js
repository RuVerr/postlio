const { mainKeyboard } = require("../keyboards/mainKeyboard");

function registerStartHandler(bot) {
  bot.start(async (ctx) => {
    await ctx.reply("🎬 Добро пожаловать в Postlio!\n\nВыберите действие:", mainKeyboard());
  });
}

module.exports = {
  registerStartHandler
};
