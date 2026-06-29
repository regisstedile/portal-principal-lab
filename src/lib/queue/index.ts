/**
 * BullMQ Queue Setup
 * Job queues for audio and video pipeline processing
 */

import { Queue, QueueOptions } from 'bullmq'
import Redis from 'ioredis'

// Redis connection for BullMQ
const connection = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: null, // Required for BullMQ
  enableReadyCheck: false,
})

connection.on('connect', () => {
  console.log('BullMQ Redis connection established')
})

connection.on('error', (err) => {
  console.error('BullMQ Redis connection error:', err)
})

// Default queue options
const defaultQueueOptions: QueueOptions = {
  connection,
  defaultJobOptions: {
    removeOnComplete: {
      count: 100, // Keep last 100 completed jobs
      age: 24 * 3600, // Remove after 24 hours
    },
    removeOnFail: {
      count: 500, // Keep last 500 failed jobs for debugging
    },
    attempts: 3, // Retry failed jobs up to 3 times
    backoff: {
      type: 'exponential',
      delay: 1000, // Start with 1s delay, then 2s, 4s...
    },
  },
}

/**
 * Audio Pipeline Queue
 * Handles: Transcription → Analysis → Music Generation → Ableton Import
 */
export const audioPipelineQueue = new Queue('audio-pipeline', defaultQueueOptions)

/**
 * Video Pipeline Queue
 * Handles: Character Generation → Script → Background Music
 */
export const videoPipelineQueue = new Queue('video-pipeline', defaultQueueOptions)

// // Queue event listeners for monitoring
// audioPipelineQueue.on('waiting', (job: any) => {
//   console.log(`[Audio Pipeline] Job ${job.id} is waiting`)
// })

// audioPipelineQueue.on('active', (job: any) => {
//   console.log(`[Audio Pipeline] Job ${job.id} has started`)
// })

// audioPipelineQueue.on('completed', (job: any) => {
//   console.log(`[Audio Pipeline] Job ${job.id} has completed`)
// })

// audioPipelineQueue.on('failed', (job: any, err: any) => {
//   console.error(`[Audio Pipeline] Job ${job?.id} has failed:`, err.message)
// })

// videoPipelineQueue.on('waiting', (job: any) => {
//   console.log(`[Video Pipeline] Job ${job.id} is waiting`)
// })

// videoPipelineQueue.on('active', (job: any) => {
//   console.log(`[Video Pipeline] Job ${job.id} has started`)
// })

// videoPipelineQueue.on('completed', (job: any) => {
//   console.log(`[Video Pipeline] Job ${job.id} has completed`)
// })

// videoPipelineQueue.on('failed', (job: any, err: any) => {
//   console.error(`[Video Pipeline] Job ${job?.id} has failed:`, err.message)
// })

/**
 * Graceful shutdown
 */
export async function closeQueues(): Promise<void> {
  await audioPipelineQueue.close()
  await videoPipelineQueue.close()
  await connection.quit()
  console.log('All queues closed')
}

// Handle process termination
if (typeof process !== 'undefined') {
  process.on('SIGTERM', async () => {
    console.log('SIGTERM received, closing queues...')
    await closeQueues()
    process.exit(0)
  })

  process.on('SIGINT', async () => {
    console.log('SIGINT received, closing queues...')
    await closeQueues()
    process.exit(0)
  })
}

export default {
  audioPipelineQueue,
  videoPipelineQueue,
  connection,
  closeQueues,
}
