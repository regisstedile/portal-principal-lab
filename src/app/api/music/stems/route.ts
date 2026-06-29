import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
    try {
        const formData = await req.formData();
        const file = formData.get('file') as File;
        const apiKey = process.env.ELEVENLABS_API_KEY;

        if (!file) {
            return NextResponse.json({ error: 'Audio file is required' }, { status: 400 });
        }

        if (!apiKey) {
            return NextResponse.json({ error: 'ELEVENLABS_API_KEY nao configurada.' }, { status: 500 });
        }

        if (file.size > 25 * 1024 * 1024) {
            return NextResponse.json({ error: 'Arquivo excede 25MB.' }, { status: 413 });
        }

        console.log('Separating stems for file:', file.name, 'Size:', file.size);

        // For the stem separation, we need to send the file as FormData with model_id
        const apiFormData = new FormData();
        apiFormData.append('file', file);
        apiFormData.append('model_id', 'six_stems_v1'); // Use the correct model for stem separation

        const response = await fetch('https://api.elevenlabs.io/v1/music/separate-stems', {
            method: 'POST',
            headers: {
                'xi-api-key': apiKey,
            },
            body: apiFormData,
        });

        if (!response.ok) {
            const errorData = await response.text();
            console.error('ElevenLabs API error:', errorData);
            return NextResponse.json(
                { error: 'Falha ao separar stems da ElevenLabs', details: errorData },
                { status: response.status }
            );
        }

        const zipBuffer = await response.arrayBuffer();

        return new NextResponse(zipBuffer, {
            headers: {
                'Content-Type': 'application/zip',
                'Content-Disposition': 'attachment; filename="stems.zip"',
            },
        });

    } catch (error: unknown) {
        console.error('Error separating stems:', error);
        return NextResponse.json(
            { error: (error instanceof Error ? error.message : 'Falha interna ao separar stems') },
            { status: 500 }
        );
    }
}