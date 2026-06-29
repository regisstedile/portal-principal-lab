import { audioPipelineQueue } from '@/lib/queue'

export interface PipelineOptions {
    priority?: number
    delay?: number
}

export class AudioPipelineService {
    /**
     * Trigger Ableton Live Control
     */
    static async triggerAbleton(
        data: { trackIndex?: number; clipIndex?: number; bpm?: number },
        options?: PipelineOptions
    ) {
        return await audioPipelineQueue.add(
            'ableton-control',
            {
                action: 'ableton_control',
                ...data,
            },
            {
                priority: options?.priority,
                delay: options?.delay,
            }
        )
    }

    /**
     * Start Transcription Job
     */
    static async startTranscription(fileUrl: string, options?: PipelineOptions) {
        return await audioPipelineQueue.add(
            'transcription',
            {
                action: 'transcribe',
                fileUrl,
            },
            {
                priority: options?.priority,
                delay: options?.delay,
            }
        )
    }

    /**
     * Start Analysis Job
     */
    static async startAnalysis(fileUrl: string, options?: PipelineOptions) {
        return await audioPipelineQueue.add(
            'analysis',
            {
                action: 'analyze',
                fileUrl,
            },
            {
                priority: options?.priority,
                delay: options?.delay,
            }
        )
    }

    /**
     * Start Music Generation Job
     */
    static async generateMusic(prompt: string, options?: PipelineOptions) {
        return await audioPipelineQueue.add(
            'music-generation',
            {
                action: 'generate_music',
                prompt,
            },
            {
                priority: options?.priority,
                delay: options?.delay,
            }
        )
    }
}
