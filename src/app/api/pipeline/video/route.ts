import { NextResponse } from 'next/server'
import { VideoPipelineService } from '@/lib/services/video-pipeline'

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
            case 'generate_script':
                if (!data.topic) return NextResponse.json({ error: 'Topic is required' }, { status: 400 })
                job = await VideoPipelineService.generateScript(data.topic)
                break

            case 'generate_character':
                job = await VideoPipelineService.generateCharacter()
                break

            case 'render_video':
                if (!data.script || !data.characterId || !data.audioUrl) {
                    return NextResponse.json({ error: 'Script, CharacterId and AudioUrl are required' }, { status: 400 })
                }
                job = await VideoPipelineService.renderVideo(data)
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
        console.error('Video Pipeline API Error:', error)
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        )
    }
}
