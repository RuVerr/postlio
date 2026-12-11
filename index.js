require("dotenv").config();

const express = require("express");
const { Telegraf } = require("telegraf");

const { registerStartHandler } = require("./src/bot/handlers/startHandler");

const { registerTemplateHandler } = require("./src/bot/handlers/templateHandler");

const { registerVideoHandler } = require("./src/bot/handlers/videoHandler");

const { registerCommonHandler } = require("./src/bot/handlers/commonHandler");

// Environment
const BOT_TOKEN = process.env.BOT_TOKEN;
const WEBHOOK_DOMAIN = process.env.WEBHOOK_DOMAIN;
const PORT = process.env.PORT || 3000;

if (!BOT_TOKEN || !WEBHOOK_DOMAIN) {
  throw new Error("BOT_TOKEN или WEBHOOK_DOMAIN не заданы");
}

// Telegram bot
const bot = new Telegraf(BOT_TOKEN);

// Register handlers
registerStartHandler(bot);
registerTemplateHandler(bot);
registerVideoHandler(bot);
registerCommonHandler(bot);

// Express server
const app = express();

app.get("/", (req, res) => {
  res.status(200).send("Postlio is running");
});

// Webhook endpoint
const webhookPath = `/telegram/${BOT_TOKEN}`;

app.use(bot.webhookCallback(webhookPath));

// Start server
const server = app.listen(PORT, async () => {
  try {
    await bot.telegram.setWebhook(`https://${WEBHOOK_DOMAIN}${webhookPath}`);

    console.log("🤖 Postlio запущен");
    console.log(`🌐 Webhook: https://${WEBHOOK_DOMAIN}${webhookPath}`);
  } catch (error) {
    console.error("Webhook error:", error);
    process.exit(1);
  }
});

// Graceful shutdown
async function shutdown(signal) {
  console.log(`Получен сигнал ${signal}`);

  try {
    await bot.telegram.deleteWebhook();
  } catch (error) {
    console.error("Webhook cleanup error:", error.message);
  }

  server.close(() => {
    console.log("Postlio остановлен");
    process.exit(0);
  });
}

process.once("SIGINT", () => shutdown("SIGINT"));
process.once("SIGTERM", () => shutdown("SIGTERM"));
