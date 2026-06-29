import { videoPipelineQueue } from '@/lib/queue'
import { PipelineOptions } from './audio-pipeline'

export class VideoPipelineService {
    /**
     * Start Script Generation
     */
    static async generateScript(topic: string, options?: PipelineOptions) {
        return await videoPipelineQueue.add(
            'script-generation',
            {
                action: 'generate_script',
                topic,
            },
            {
                priority: options?.priority,
                delay: options?.delay,
            }
        )
    }

    /**
     * Start Character Generation
     */
    static async generateCharacter(options?: PipelineOptions) {
        return await videoPipelineQueue.add(
            'character-generation',
            {
                action: 'generate_character',
            },
            {
                priority: options?.priority,
                delay: options?.delay,
            }
        )
    }

    /**
     * Start Video Rendering
     */
    static async renderVideo(
        data: { script: string; characterId: string; audioUrl: string },
        options?: PipelineOptions
    ) {
        return await videoPipelineQueue.add(
            'video-render',
            {
                action: 'render_video',
                ...data,
            },
            {
                priority: options?.priority,
                delay: options?.delay,
            }
        )
    }
}
