const { createQueue, hasQueue } = require("../../services/queueService");

const {
  templateTypeKeyboard,
  watermarkPositionKeyboard,
  templateListKeyboard,
  templateActionsKeyboard,
  deleteTemplateKeyboard,
  templateEditKeyboard,
  templateEditTypeKeyboard
} = require("../keyboards/templateKeyboard");

const {
  getTemplates,
  getTemplateById,
  createTemplate,
  updateTemplate,
  deleteTemplate
} = require("../../services/templateService");

const {
  validateVideoType,
  validatePosition,
  validateOpacity,
  validateFontSize,
  validateTemplateName,
  validateWatermarkText
} = require("../../utils/validation");

const { setState, getState, deleteState } = require("../states/stateManager");

const { normalizeText } = require("../../utils/helpers");

function registerTemplateHandler(bot) {
  // =========================================================
  // СОЗДАНИЕ ШАБЛОНА
  // =========================================================

  bot.action("template:create", async (ctx) => {
    const userId = ctx.from.id;

    setState(userId, {
      type: "template:create",
      step: "type",
      data: {}
    });

    await ctx.answerCbQuery();

    await ctx.editMessageText("🎨 Создание шаблона\n\nВыберите тип видео:", templateTypeKeyboard());
  });

  // ---------------------------------------------------------
  // Тип видео
  // ---------------------------------------------------------

  bot.action(/^template:use:(.+)$/, async (ctx) => {
    const userId = ctx.from.id;
    const templateId = ctx.match[1];

    const template = await getTemplateById(userId, templateId);

    await ctx.answerCbQuery();

    if (!template) {
      await ctx.editMessageText("❌ Шаблон не найден.");

      return;
    }

    if (hasQueue(userId)) {
      await ctx.editMessageText("⚠️ У вас уже есть активная очередь.\n\nСначала завершите или остановите её.");

      return;
    }

    createQueue(userId, {
      ...template,
      watermark: {
        ...template.watermark
      }
    });

    deleteState(userId);

    await ctx.editMessageText(
      `🎬 Шаблон "${template.name}" выбран.\n\n` +
        "Отправьте видео.\n\n" +
        "Можно отправить до 10 видео.\n" +
        "Видео будут обработаны по очереди.",
      {
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: "❌ Остановить очередь",
                callback_data: "video:queue:cancel"
              }
            ]
          ]
        }
      }
    );
  });

  // ---------------------------------------------------------
  // Положение watermark
  // ---------------------------------------------------------

  bot.action(/^template:position:(top-left|top-right|center|bottom-left|bottom-right)$/, async (ctx) => {
    const userId = ctx.from.id;
    const position = ctx.match[1];

    const state = getState(userId);

    if (!state) {
      await ctx.answerCbQuery("Сессия не найдена.");
      return;
    }

    if (state.type === "template:create") {
      if (state.step !== "position") {
        await ctx.answerCbQuery("Сейчас этот шаг недоступен.");
        return;
      }

      if (!validatePosition(position)) {
        await ctx.answerCbQuery("Некорректное положение.");
        return;
      }

      state.data.watermark.position = position;
      state.step = "opacity";

      setState(userId, state);

      await ctx.answerCbQuery();

      await ctx.editMessageText("🔆 Введите прозрачность watermark.\n\nОт 0 до 100.\n\nНапример: 50", {
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: "❌ Отмена",
                callback_data: "action:cancel"
              }
            ]
          ]
        }
      });

      return;
    }

    if (state.type === "template:edit" && state.step === "position") {
      if (!validatePosition(position)) {
        await ctx.answerCbQuery("Некорректное положение.");
        return;
      }

      await updateTemplate(userId, state.templateId, {
        watermark: {
          position
        }
      });

      deleteState(userId);

      await ctx.answerCbQuery("Сохранено");

      const template = await getTemplateById(userId, state.templateId);

      await ctx.editMessageText(formatTemplate(template), templateActionsKeyboard(template.id));
    }
  });

  // ---------------------------------------------------------
  // Список шаблонов
  // ---------------------------------------------------------

  bot.action("template:list", async (ctx) => {
    const userId = ctx.from.id;

    deleteState(userId);

    const templates = await getTemplates(userId);

    await ctx.answerCbQuery();

    if (templates.length === 0) {
      await ctx.editMessageText("📋 У вас пока нет шаблонов.\n\nСоздайте первый шаблон:", templateListKeyboard([]));

      return;
    }

    await ctx.editMessageText("📋 Ваши шаблоны:\n\nВыберите шаблон:", templateListKeyboard(templates));
  });

  // ---------------------------------------------------------
  // Выбор шаблона
  // ---------------------------------------------------------

  bot.action(/^template:select:(.+)$/, async (ctx) => {
    const userId = ctx.from.id;
    const templateId = ctx.match[1];

    const template = await getTemplateById(userId, templateId);

    await ctx.answerCbQuery();

    if (!template) {
      await ctx.editMessageText("❌ Шаблон не найден.", templateListKeyboard(await getTemplates(userId)));

      return;
    }

    await ctx.editMessageText(formatTemplate(template), templateActionsKeyboard(template.id));
  });

  // ---------------------------------------------------------
  // Использовать шаблон
  // ---------------------------------------------------------

  bot.action(/^template:use:(.+)$/, async (ctx) => {
    const userId = ctx.from.id;
    const templateId = ctx.match[1];

    const template = await getTemplateById(userId, templateId);

    await ctx.answerCbQuery();

    if (!template) {
      await ctx.editMessageText("❌ Шаблон не найден.", templateListKeyboard(await getTemplates(userId)));

      return;
    }

    deleteState(userId);

    setState(userId, {
      type: "video:waiting",
      step: "waiting-video",
      template,
      videos: []
    });

    await ctx.editMessageText(
      `🎬 Шаблон "${template.name}" выбран.\n\nТеперь отправьте видео.\n\nМожно отправить до 10 видео.`,
      {
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: "❌ Отмена",
                callback_data: "action:cancel"
              }
            ]
          ]
        }
      }
    );
  });

  // =========================================================
  // УДАЛЕНИЕ
  // =========================================================

  bot.action(/^template:delete:(.+)$/, async (ctx) => {
    const userId = ctx.from.id;
    const templateId = ctx.match[1];

    const template = await getTemplateById(userId, templateId);

    await ctx.answerCbQuery();

    if (!template) {
      await ctx.editMessageText("❌ Шаблон не найден.");

      return;
    }

    await ctx.editMessageText(
      `🗑️ Удалить шаблон "${template.name}"?\n\nЭто действие нельзя отменить.`,
      deleteTemplateKeyboard(template.id)
    );
  });

  bot.action(/^template:delete-confirm:(.+)$/, async (ctx) => {
    const userId = ctx.from.id;
    const templateId = ctx.match[1];

    const deleted = await deleteTemplate(userId, templateId);

    await ctx.answerCbQuery();

    if (!deleted) {
      await ctx.editMessageText("❌ Шаблон не найден.");

      return;
    }

    const templates = await getTemplates(userId);

    await ctx.editMessageText("✅ Шаблон удалён.\n\nВаши шаблоны:", templateListKeyboard(templates));
  });

  // =========================================================
  // РЕДАКТИРОВАНИЕ
  // =========================================================

  bot.action(/^template:edit:([a-f0-9-]{36})$/, async (ctx) => {
    const userId = ctx.from.id;
    const templateId = ctx.match[1];

    const template = await getTemplateById(userId, templateId);

    await ctx.answerCbQuery();

    if (!template) {
      await ctx.editMessageText("❌ Шаблон не найден.");

      return;
    }

    deleteState(userId);

    await ctx.editMessageText(
      `✏️ Редактирование "${template.name}"\n\nЧто изменить?`,
      templateEditKeyboard(template.id)
    );
  });

  // ---------------------------------------------------------
  // Редактирование типа
  // ---------------------------------------------------------

  bot.action(/^template:edit:type:(.+)$/, async (ctx) => {
    const userId = ctx.from.id;
    const templateId = ctx.match[1];

    const template = await getTemplateById(userId, templateId);

    await ctx.answerCbQuery();

    if (!template) {
      await ctx.editMessageText("❌ Шаблон не найден.");

      return;
    }

    await ctx.editMessageText("🎬 Выберите новый тип видео:", templateEditTypeKeyboard(template.id));
  });

  bot.action(/^template:edit:type:(square|circle):(.+)$/, async (ctx) => {
    const userId = ctx.from.id;
    const type = ctx.match[1];
    const templateId = ctx.match[2];

    if (!validateVideoType(type)) {
      await ctx.answerCbQuery("Некорректный тип.");
      return;
    }

    const template = await updateTemplate(userId, templateId, { type });

    await ctx.answerCbQuery("Сохранено");

    if (!template) {
      await ctx.editMessageText("❌ Шаблон не найден.");
      return;
    }

    await ctx.editMessageText(formatTemplate(template), templateActionsKeyboard(template.id));
  });

  // ---------------------------------------------------------
  // Редактирование watermark
  // ---------------------------------------------------------

  bot.action(/^template:edit:watermark:(.+)$/, async (ctx) => {
    const userId = ctx.from.id;
    const templateId = ctx.match[1];

    const template = await getTemplateById(userId, templateId);

    await ctx.answerCbQuery();

    if (!template) {
      await ctx.editMessageText("❌ Шаблон не найден.");
      return;
    }

    setState(userId, {
      type: "template:edit",
      step: "watermark",
      templateId
    });

    await ctx.editMessageText(`💧 Текущий watermark:\n${template.watermark.text}\n\nВведите новый текст:`, {
      reply_markup: {
        inline_keyboard: [
          [
            {
              text: "❌ Отмена",
              callback_data: "action:cancel"
            }
          ]
        ]
      }
    });
  });

  // ---------------------------------------------------------
  // Редактирование положения
  // ---------------------------------------------------------

  bot.action(/^template:edit:position:(.+)$/, async (ctx) => {
    const userId = ctx.from.id;
    const templateId = ctx.match[1];

    const template = await getTemplateById(userId, templateId);

    await ctx.answerCbQuery();

    if (!template) {
      await ctx.editMessageText("❌ Шаблон не найден.");
      return;
    }

    setState(userId, {
      type: "template:edit",
      step: "position",
      templateId
    });

    await ctx.editMessageText("📍 Выберите новое положение watermark:", watermarkPositionKeyboard());
  });

  // ---------------------------------------------------------
  // Редактирование opacity
  // ---------------------------------------------------------

  bot.action(/^template:edit:opacity:(.+)$/, async (ctx) => {
    const userId = ctx.from.id;
    const templateId = ctx.match[1];

    const template = await getTemplateById(userId, templateId);

    await ctx.answerCbQuery();

    if (!template) {
      await ctx.editMessageText("❌ Шаблон не найден.");
      return;
    }

    setState(userId, {
      type: "template:edit",
      step: "opacity",
      templateId
    });

    await ctx.editMessageText(
      `🔆 Текущая прозрачность: ${template.watermark.opacity}\n\nВведите новое значение от 0 до 100:`,
      {
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: "❌ Отмена",
                callback_data: "action:cancel"
              }
            ]
          ]
        }
      }
    );
  });

  // ---------------------------------------------------------
  // Редактирование размера шрифта
  // ---------------------------------------------------------

  bot.action(/^template:edit:font-size:(.+)$/, async (ctx) => {
    const userId = ctx.from.id;
    const templateId = ctx.match[1];

    const template = await getTemplateById(userId, templateId);

    await ctx.answerCbQuery();

    if (!template) {
      await ctx.editMessageText("❌ Шаблон не найден.");
      return;
    }

    setState(userId, {
      type: "template:edit",
      step: "font-size",
      templateId
    });

    await ctx.editMessageText(
      `🔤 Текущий размер: ${template.watermark.fontSize}\n\nВведите новый размер от 8 до 200:`,
      {
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: "❌ Отмена",
                callback_data: "action:cancel"
              }
            ]
          ]
        }
      }
    );
  });

  // ---------------------------------------------------------
  // Редактирование названия
  // ---------------------------------------------------------

  bot.action(/^template:edit:name:(.+)$/, async (ctx) => {
    const userId = ctx.from.id;
    const templateId = ctx.match[1];

    const template = await getTemplateById(userId, templateId);

    await ctx.answerCbQuery();

    if (!template) {
      await ctx.editMessageText("❌ Шаблон не найден.");
      return;
    }

    setState(userId, {
      type: "template:edit",
      step: "name",
      templateId
    });

    await ctx.editMessageText(`🏷️ Текущее название: ${template.name}\n\nВведите новое название:`, {
      reply_markup: {
        inline_keyboard: [
          [
            {
              text: "❌ Отмена",
              callback_data: "action:cancel"
            }
          ]
        ]
      }
    });
  });

  // =========================================================
  // ТЕКСТОВЫЕ ШАГИ СОЗДАНИЯ / РЕДАКТИРОВАНИЯ
  // =========================================================

  bot.on("text", async (ctx, next) => {
    const userId = ctx.from.id;
    const state = getState(userId);

    if (!state) {
      return next();
    }

    const text = normalizeText(ctx.message.text);

    // -------------------------------------------------------
    // Создание: watermark
    // -------------------------------------------------------

    if (state.type === "template:create" && state.step === "watermark") {
      if (!validateWatermarkText(text)) {
        await ctx.reply("❌ Некорректный текст.\n\nДлина должна быть от 1 до 100 символов.");
        return;
      }

      state.data.watermark = {
        text
      };

      state.step = "position";

      setState(userId, state);

      await ctx.reply("📍 Выберите положение watermark:", watermarkPositionKeyboard());

      return;
    }

    // -------------------------------------------------------
    // Создание: opacity
    // -------------------------------------------------------

    if (state.type === "template:create" && state.step === "opacity") {
      if (!validateOpacity(text)) {
        await ctx.reply("❌ Введите число от 0 до 100.");
        return;
      }

      state.data.watermark.opacity = Number(text);

      state.step = "font-size";

      setState(userId, state);

      await ctx.reply("🔤 Введите размер шрифта.\n\nДопустимо: от 8 до 200.\n\nНапример: 40");

      return;
    }

    // -------------------------------------------------------
    // Создание: font size
    // -------------------------------------------------------

    if (state.type === "template:create" && state.step === "font-size") {
      if (!validateFontSize(text)) {
        await ctx.reply("❌ Введите размер от 8 до 200.");
        return;
      }

      state.data.watermark.fontSize = Number(text);

      state.step = "name";

      setState(userId, state);

      await ctx.reply("🏷️ Введите название шаблона.\n\nНапример:\nМой основной");

      return;
    }

    // -------------------------------------------------------
    // Создание: name
    // -------------------------------------------------------

    if (state.type === "template:create" && state.step === "name") {
      if (!validateTemplateName(text)) {
        await ctx.reply("❌ Название должно содержать от 1 до 50 символов.");
        return;
      }

      state.data.name = text;

      const template = await createTemplate(userId, state.data);

      deleteState(userId);

      await ctx.reply(
        `✅ Шаблон "${template.name}" создан.\n\n${formatTemplate(template)}`,
        templateActionsKeyboard(template.id)
      );

      return;
    }

    // =======================================================
    // РЕДАКТИРОВАНИЕ
    // =======================================================

    if (state.type === "template:edit" && state.step === "watermark") {
      if (!validateWatermarkText(text)) {
        await ctx.reply("❌ Текст должен содержать от 1 до 100 символов.");
        return;
      }

      const template = await updateTemplate(userId, state.templateId, {
        watermark: {
          text
        }
      });

      deleteState(userId);

      if (!template) {
        await ctx.reply("❌ Шаблон не найден.");
        return;
      }

      await ctx.reply(`✅ Watermark изменён.\n\n${formatTemplate(template)}`, templateActionsKeyboard(template.id));

      return;
    }

    if (state.type === "template:edit" && state.step === "opacity") {
      if (!validateOpacity(text)) {
        await ctx.reply("❌ Введите число от 0 до 100.");
        return;
      }

      const template = await updateTemplate(userId, state.templateId, {
        watermark: {
          opacity: Number(text)
        }
      });

      deleteState(userId);

      if (!template) {
        await ctx.reply("❌ Шаблон не найден.");
        return;
      }

      await ctx.reply(`✅ Прозрачность изменена.\n\n${formatTemplate(template)}`, templateActionsKeyboard(template.id));

      return;
    }

    if (state.type === "template:edit" && state.step === "font-size") {
      if (!validateFontSize(text)) {
        await ctx.reply("❌ Введите размер от 8 до 200.");
        return;
      }

      const template = await updateTemplate(userId, state.templateId, {
        watermark: {
          fontSize: Number(text)
        }
      });

      deleteState(userId);

      if (!template) {
        await ctx.reply("❌ Шаблон не найден.");
        return;
      }

      await ctx.reply(`✅ Размер шрифта изменён.\n\n${formatTemplate(template)}`, templateActionsKeyboard(template.id));

      return;
    }

    if (state.type === "template:edit" && state.step === "name") {
      if (!validateTemplateName(text)) {
        await ctx.reply("❌ Название должно содержать от 1 до 50 символов.");
        return;
      }

      const template = await updateTemplate(userId, state.templateId, {
        name: text
      });

      deleteState(userId);

      if (!template) {
        await ctx.reply("❌ Шаблон не найден.");
        return;
      }

      await ctx.reply(`✅ Название изменено.\n\n${formatTemplate(template)}`, templateActionsKeyboard(template.id));

      return;
    }

    return next();
  });
}

// ===========================================================
// FORMAT TEMPLATE
// ===========================================================

function formatTemplate(template) {
  const positionNames = {
    "top-left": "слева сверху",
    "top-right": "справа сверху",
    center: "по центру",
    "bottom-left": "слева снизу",
    "bottom-right": "справа снизу"
  };

  const typeNames = {
    square: "⬛ Квадратное",
    circle: "🔵 Кружок"
  };

  return [
    `📄 Шаблон: ${template.name}`,
    "",
    `🎬 Тип: ${typeNames[template.type]}`,
    `💧 Watermark: ${template.watermark.text}`,
    `📍 Положение: ${positionNames[template.watermark.position]}`,
    `🔆 Прозрачность: ${template.watermark.opacity}%`,
    `🔤 Размер шрифта: ${template.watermark.fontSize}`
  ].join("\n");
}

module.exports = {
  registerTemplateHandler
};
