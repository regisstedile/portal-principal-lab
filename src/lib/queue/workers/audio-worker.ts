import { Worker, Job } from 'bullmq'
import Redis from 'ioredis'

// Redis connection for Worker (needs separate connection from Queue)
const connection = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
    maxRetriesPerRequest: null,
})

interface AudioJobData {
    fileUrl?: string
    prompt?: string
    trackIndex?: number
    clipIndex?: number
    bpm?: number
    action: 'transcribe' | 'analyze' | 'generate_music' | 'ableton_control'
}

const TRANSCRIPTION_SERVICE_URL = process.env.TRANSCRIPTION_SERVICE_URL || 'http://localhost:8001'
const ABLETON_SERVICE_URL = process.env.ABLETON_SERVICE_URL || 'http://localhost:8002'

export const audioWorker = new Worker<AudioJobData>(
    'audio-pipeline',
    async (job: Job<AudioJobData>) => {
        console.log(`[Audio Worker] Processing job ${job.id}: ${job.name}`)
        const { action, fileUrl, prompt, trackIndex, clipIndex, bpm } = job.data

        try {
            switch (action) {
                case 'transcribe':
                    // Call Transcription Service
                    console.log(`[Audio Worker] Transcribing file: ${fileUrl}`)
                    // In a real app, we would fetch the file and send it to the service
                    // For MVP, we might pass a path or URL if the service supports it
                    // Or we assume the file is available via shared storage
                    break

                case 'analyze':
                    console.log(`[Audio Worker] Analyzing file: ${fileUrl}`)
                    // Call existing Analysis API
                    // Note: In a real scenario, we'd use a shared service. For now, we mock the call or use internal fetch if applicable.
                    // Since the existing API expects a file upload, and we have a fileUrl (likely local or S3),
                    // we would ideally refactor the analysis logic to a service.
                    // For this MVP, we'll assume the analysis service is reachable or we implement the logic here.

                    // Placeholder for calling the analysis logic directly or via internal API
                    // const analysisResult = await analyzeAudioService.analyze(fileUrl);
                    break;

                case 'generate_music':
                    console.log(`[Audio Worker] Generating music for prompt: ${prompt}`)
                    if (!prompt) throw new Error('Prompt is required for music generation')

                    // Call Music Generation API
                    const musicGenUrl = 'http://localhost:3000/api/music/generate'; // Internal URL
                    const response = await fetch(musicGenUrl, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ prompt, duration: 30 }) // Default duration
                    });

                    if (!response.ok) {
                        throw new Error(`Music generation failed: ${response.statusText}`);
                    }
                    const result = await response.json();
                    console.log(`[Audio Worker] Music generated: ${result.audioUrl}`);
                    break;

                case 'ableton_control':
                    if (bpm) {
                        console.log(`[Audio Worker] Setting Ableton Tempo to ${bpm}`)
                        await fetch(`${ABLETON_SERVICE_URL}/live/tempo`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ bpm })
                        })
                    }
                    if (trackIndex !== undefined && clipIndex !== undefined) {
                        console.log(`[Audio Worker] Firing Clip ${clipIndex} on Track ${trackIndex}`)
                        await fetch(`${ABLETON_SERVICE_URL}/live/clip/fire`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ track_index: trackIndex, clip_index: clipIndex })
                        })
                    }
                    break

                default:
                    console.warn(`[Audio Worker] Unknown action: ${action}`)
            }

            return { status: 'success', action }

        } catch (error: any) {
            console.error(`[Audio Worker] Job failed: ${error.message}`)
            throw error
        }
    },
    {
        connection,
        concurrency: 5, // Process up to 5 jobs concurrently
    }
)

audioWorker.on('completed', (job: Job) => {
    console.log(`[Audio Worker] Job ${job.id} completed!`)
})

audioWorker.on('failed', (job: Job | undefined, err: Error) => {
    console.error(`[Audio Worker] Job ${job?.id} failed: ${err.message}`)
})
