const queues = new Map();

const MAX_QUEUE_SIZE = 10;

function createQueue(userId, template) {
  const queue = {
    userId,
    template,
    jobs: [],
    status: "waiting",
    isProcessing: false,
    isCancelled: false,
    currentIndex: 0
  };

  queues.set(userId, queue);

  return queue;
}

function getQueue(userId) {
  return queues.get(userId);
}

function hasQueue(userId) {
  return queues.has(userId);
}

function addJob(userId, job) {
  const queue = getQueue(userId);

  if (!queue) {
    throw new Error("Очередь пользователя не найдена");
  }

  if (queue.jobs.length >= MAX_QUEUE_SIZE) {
    throw new Error(`Максимальное количество видео: ${MAX_QUEUE_SIZE}`);
  }

  queue.jobs.push({
    id: job.id,
    fileId: job.fileId,
    status: "waiting",
    outputPath: null,
    error: null
  });

  return queue.jobs[queue.jobs.length - 1];
}

function getQueueProgress(userId) {
  const queue = getQueue(userId);

  if (!queue) {
    return null;
  }

  const total = queue.jobs.length;

  const completed = queue.jobs.filter((job) => job.status === "completed").length;

  const failed = queue.jobs.filter((job) => job.status === "failed").length;

  const waiting = queue.jobs.filter((job) => job.status === "waiting").length;

  const processing = queue.jobs.filter((job) => job.status === "processing").length;

  return {
    total,
    completed,
    failed,
    waiting,
    processing
  };
}

function cancelQueue(userId) {
  const queue = getQueue(userId);

  if (!queue) {
    return false;
  }

  queue.isCancelled = true;
  queue.status = "cancelled";

  for (const job of queue.jobs) {
    if (job.status === "waiting") {
      job.status = "cancelled";
    }
  }

  return true;
}

function removeQueue(userId) {
  queues.delete(userId);
}

function getNextJob(queue) {
  return queue.jobs.find((job) => job.status === "waiting");
}

async function processQueue(userId, processJob, onProgress) {
  const queue = getQueue(userId);

  if (!queue) {
    throw new Error("Очередь пользователя не найдена");
  }

  if (queue.isProcessing) {
    return;
  }

  queue.isProcessing = true;
  queue.status = "processing";

  try {
    while (!queue.isCancelled) {
      const job = getNextJob(queue);

      if (!job) {
        break;
      }

      job.status = "processing";

      const currentNumber = queue.jobs.indexOf(job) + 1;

      queue.currentIndex = currentNumber;

      if (onProgress) {
        await onProgress({
          current: currentNumber,
          total: queue.jobs.length,
          job,
          progress: getQueueProgress(userId)
        });
      }

      try {
        const result = await processJob(job, queue.template);

        job.status = "completed";
        job.outputPath = result.outputPath;

        if (onProgress) {
          await onProgress({
            current: currentNumber,
            total: queue.jobs.length,
            job,
            progress: getQueueProgress(userId)
          });
        }
      } catch (error) {
        console.error(`Ошибка обработки job ${job.id}:`, error);

        job.status = "failed";
        job.error = error.message;

        if (onProgress) {
          await onProgress({
            current: currentNumber,
            total: queue.jobs.length,
            job,
            progress: getQueueProgress(userId)
          });
        }
      }
    }

    if (queue.isCancelled) {
      queue.status = "cancelled";
    } else {
      queue.status = "completed";
    }
  } finally {
    queue.isProcessing = false;
  }

  return queue;
}

module.exports = {
  MAX_QUEUE_SIZE,
  createQueue,
  getQueue,
  hasQueue,
  addJob,
  getQueueProgress,
  cancelQueue,
  removeQueue,
  processQueue
};
