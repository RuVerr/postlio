require("dotenv").config();

const { Telegraf } = require("telegraf");

const { registerStartHandler } = require("./src/bot/handlers/startHandler");

const { registerTemplateHandler } = require("./src/bot/handlers/templateHandler");

const { registerVideoHandler } = require("./src/bot/handlers/videoHandler");

const { registerCommonHandler } = require("./src/bot/handlers/commonHandler");

const bot = new Telegraf(process.env.BOT_TOKEN);

registerStartHandler(bot);
registerTemplateHandler(bot);
registerVideoHandler(bot);
registerCommonHandler(bot);

console.log("🤖 Запускаю Postlio...");

bot.launch();

console.log("🤖 Postlio запущен");

process.once("SIGINT", () => {
  bot.stop("SIGINT");
});

process.once("SIGTERM", () => {
  bot.stop("SIGTERM");
});
