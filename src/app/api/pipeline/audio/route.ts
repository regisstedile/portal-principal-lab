import { NextResponse } from 'next/server'
import { AudioPipelineService } from '@/lib/services/audio-pipeline'

export async function POST(request: Request) {
    try {
        const body = await request.json()
        const { action, data } = body

        if (!action) {
            return NextResponse.json(
                { error: 'Action is required' },
                { status: 400 }
            )
        }

        let job

        switch (action) {
            case 'ableton_control':
                job = await AudioPipelineService.triggerAbleton(data)
                break

            case 'transcribe':
                if (!data.fileUrl) {
                    return NextResponse.json({ error: 'fileUrl is required for transcription' }, { status: 400 })
                }
                job = await AudioPipelineService.startTranscription(data.fileUrl)
                break

            default:
                return NextResponse.json(
                    { error: 'Invalid action' },
                    { status: 400 }
                )
        }

        return NextResponse.json({
            success: true,
            jobId: job.id,
            message: `Job ${action} started`,
        })

    } catch (error: any) {
        console.error('Pipeline API Error:', error)
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        )
    }
}
