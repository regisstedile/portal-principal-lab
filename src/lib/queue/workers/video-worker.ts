import { Worker, Job } from 'bullmq'
import Redis from 'ioredis'

// Redis connection for Worker
const connection = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
    maxRetriesPerRequest: null,
})

interface VideoJobData {
    topic?: string
    script?: string
    characterId?: string
    audioUrl?: string
    action: 'generate_script' | 'generate_character' | 'render_video'
}

export const videoWorker = new Worker<VideoJobData>(
    'video-pipeline',
    async (job: Job<VideoJobData>) => {
        console.log(`[Video Worker] Processing job ${job.id}: ${job.name}`)
        const { action, topic, script, characterId, audioUrl } = job.data

        try {
            switch (action) {
                case 'generate_script':
                    console.log(`[Video Worker] Generating script for topic: ${topic}`)
                    // Mock OpenAI call
                    await new Promise(resolve => setTimeout(resolve, 2000))
                    const generatedScript = `Script for ${topic}: Intro... Body... Conclusion.`
                    console.log(`[Video Worker] Script generated: ${generatedScript}`)
                    return { status: 'success', script: generatedScript }

                case 'generate_character':
                    console.log(`[Video Worker] Generating character (VEO-3)`)
                    // Mock VEO-3 call
                    await new Promise(resolve => setTimeout(resolve, 3000))
                    const newCharacterId = `char_${Date.now()}`
                    console.log(`[Video Worker] Character generated: ${newCharacterId}`)
                    return { status: 'success', characterId: newCharacterId }

                case 'render_video':
                    console.log(`[Video Worker] Rendering video with Script: ${script?.substring(0, 20)}... and Audio: ${audioUrl}`)
                    // Mock Rendering
                    await new Promise(resolve => setTimeout(resolve, 5000))
                    const videoUrl = `http://localhost:3000/videos/render_${Date.now()}.mp4`
                    console.log(`[Video Worker] Video rendered: ${videoUrl}`)
                    return { status: 'success', videoUrl }

                default:
                    console.warn(`[Video Worker] Unknown action: ${action}`)
            }

            return { status: 'success', action }

        } catch (error: any) {
            console.error(`[Video Worker] Job failed: ${error.message}`)
            throw error
        }
    },
    {
        connection,
        concurrency: 2, // Heavy processing, lower concurrency
    }
)

videoWorker.on('completed', (job: Job) => {
    console.log(`[Video Worker] Job ${job.id} completed!`)
})

videoWorker.on('failed', (job: Job | undefined, err: Error) => {
    console.error(`[Video Worker] Job ${job?.id} failed: ${err.message}`)
})
