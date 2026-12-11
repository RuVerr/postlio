const { mainKeyboard } = require("../keyboards/mainKeyboard");
const { deleteState, hasState } = require("../states/stateManager");

async function safeAnswerCallback(ctx) {
  try {
    await ctx.answerCbQuery();
  } catch (error) {
    console.warn("Не удалось ответить на callback query:", error.description || error.message);
  }
}

async function safeEditMessage(ctx, text, extra) {
  try {
    await ctx.editMessageText(text, extra);
  } catch (error) {
    if (error.description === "Bad Request: message is not modified") {
      return;
    }

    throw error;
  }
}

function registerCommonHandler(bot) {
  bot.action("action:cancel", async (ctx) => {
    const userId = ctx.from.id;

    if (hasState(userId)) {
      deleteState(userId);
    }

    await safeAnswerCallback(ctx);

    await safeEditMessage(ctx, "❌ Текущее действие отменено.\n\nВыберите действие:", mainKeyboard());
  });

  bot.action("action:menu", async (ctx) => {
    const userId = ctx.from.id;

    if (hasState(userId)) {
      deleteState(userId);
    }

    await safeAnswerCallback(ctx);

    await safeEditMessage(ctx, "🏠 Главное меню\n\nВыберите действие:", mainKeyboard());
  });

  bot.on("text", async (ctx) => {
    const userId = ctx.from.id;

    if (hasState(userId)) {
      return;
    }

    await ctx.reply("Я не понял эту команду.\n\nИспользуйте меню Postlio:", mainKeyboard());
  });
}

module.exports = {
  registerCommonHandler
};
