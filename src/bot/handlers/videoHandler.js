const { getTemplates, getTemplateById } = require("../../services/templateService");

const {
  createQueue,
  getQueue,
  hasQueue,
  addJob,
  processQueue,
  cancelQueue,
  removeQueue,
  MAX_QUEUE_SIZE
} = require("../../services/queueService");

const { processTelegramVideo, cleanupVideoJob } = require("../../services/videoService");

const { videoTemplateKeyboard, videoQueueKeyboard, videoQueueFinishedKeyboard } = require("../keyboards/videoKeyboard");

const { generateId } = require("../../utils/helpers");
const { MAX_VIDEO_SIZE } = require("../../utils/validation");

function registerVideoHandler(bot) {
  async function safeAnswerCallback(ctx) {
    try {
      await ctx.answerCbQuery();
    } catch (error) {
      console.warn("Не удалось ответить на callback query:", error.description || error.message);
    }
  }

  // Выбор обработки видео
  bot.action("video:process", async (ctx) => {
    const userId = ctx.from.id;
    const templates = await getTemplates(userId);

    await safeAnswerCallback(ctx);

    if (templates.length === 0) {
      await ctx.editMessageText("❌ У вас нет шаблонов.\n\nСначала создайте хотя бы один шаблон.");
      return;
    }

    await ctx.editMessageText("🎬 Выберите шаблон для обработки:", videoTemplateKeyboard(templates));
  });

  // Выбор шаблона
  bot.action(/^video:template:(.+)$/, async (ctx) => {
    const userId = ctx.from.id;
    const templateId = ctx.match[1];

    const template = await getTemplateById(userId, templateId);

    await safeAnswerCallback(ctx);

    if (!template) {
      await ctx.editMessageText("❌ Шаблон не найден.");
      return;
    }

    if (hasQueue(userId)) {
      await ctx.editMessageText(
        "⚠️ У вас уже есть активная очередь.\n\nСначала завершите или остановите её.",
        videoQueueKeyboard()
      );
      return;
    }

    createQueue(userId, {
      ...template,
      watermark: {
        ...template.watermark
      }
    });

    await ctx.editMessageText(
      `🎬 Шаблон "${template.name}" выбран.\n\nОтправьте до ${MAX_QUEUE_SIZE} видео.\n\nВидео будут обработаны по очереди.`,
      videoQueueKeyboard()
    );
  });

  // Получение видео
  bot.on("video", async (ctx, next) => {
    const userId = ctx.from.id;
    const queue = getQueue(userId);

    if (!queue) {
      return next();
    }

    if (queue.isCancelled) {
      await ctx.reply("❌ Эта очередь уже остановлена.\n\nСоздайте новую очередь через меню.");
      return;
    }

    if (queue.jobs.length >= MAX_QUEUE_SIZE) {
      await ctx.reply(`❌ В одной очереди максимум ${MAX_QUEUE_SIZE} видео.`);
      return;
    }

    const video = ctx.message.video;

    if (video.file_size > MAX_VIDEO_SIZE) {
      await ctx.reply("❌ Видео слишком большое.\n\nМаксимальный размер: 6 MB.");
      return;
    }

    addJob(userId, {
      id: generateId(),
      fileId: video.file_id
    });

    await ctx.reply(`📥 Видео ${queue.jobs.length}/${MAX_QUEUE_SIZE} добавлено в очередь.`);

    // Запускаем обработку в фоне, не блокируя Telegram update
    if (!queue.isProcessing) {
      startQueueProcessing(bot, userId).catch(async (error) => {
        console.error("Критическая ошибка очереди:", error);

        try {
          await bot.telegram.sendMessage(userId, "❌ Произошла ошибка при обработке очереди.");
        } catch (telegramError) {
          console.error("Не удалось отправить сообщение:", telegramError.message);
        }
      });
    }
  });

  // Отмена очереди
  bot.action("video:queue:cancel", async (ctx) => {
    const userId = ctx.from.id;
    const cancelled = cancelQueue(userId);

    await safeAnswerCallback(ctx);

    if (!cancelled) {
      await ctx.editMessageText("ℹ️ Активной очереди нет.");
      return;
    }

    await ctx.editMessageText(
      "🛑 Очередь остановлена.\n\nТекущее видео может закончить обработку, остальные видео обработаны не будут."
    );
  });

  // Обработка очереди
  async function startQueueProcessing(botInstance, userId) {
    const queue = getQueue(userId);

    if (!queue || queue.isProcessing) {
      return;
    }

    await processQueue(
      userId,

      async (job, template) => {
        let result;

        try {
          result = await processTelegramVideo(botInstance, userId, job.fileId, template);

          if (template.type === "circle") {
            await botInstance.telegram.sendVideoNote(userId, {
              source: result.outputPath
            });
          } else {
            await botInstance.telegram.sendVideo(
              userId,
              {
                source: result.outputPath
              },
              {
                caption: "🎬 Готово"
              }
            );
          }

          return result;
        } finally {
          if (result?.jobId) {
            await cleanupVideoJob(userId, result.jobId);
          }
        }
      },

      async ({ current, total, job }) => {
        console.log(`User ${userId}: ${current}/${total}, ${job.status}`);
      }
    );

    const finishedQueue = getQueue(userId);

    if (!finishedQueue) {
      return;
    }

    if (finishedQueue.status === "cancelled") {
      await botInstance.telegram.sendMessage(userId, "🛑 Обработка очереди остановлена.");

      removeQueue(userId);
      return;
    }

    const completed = finishedQueue.jobs.filter((job) => job.status === "completed").length;

    const failed = finishedQueue.jobs.filter((job) => job.status === "failed").length;

    await botInstance.telegram.sendMessage(
      userId,
      ["✅ Очередь завершена.", "", `Обработано: ${completed}`, `Ошибок: ${failed}`].join("\n"),
      videoQueueFinishedKeyboard()
    );

    removeQueue(userId);
  }
}

module.exports = {
  registerVideoHandler
};
