import { NextRequest, NextResponse } from 'next/server';
import { musicGenerateRequestSchema } from '@/lib/validation/music-api';
import { ZodError } from 'zod';
import { compositionPlanCache } from '@/lib/cache/composition-plan-cache';
import { EnvValidator } from '@/lib/utils/env-validator';

export const maxDuration = 120;

export async function POST(req: NextRequest) {
    try {
        // Validate environment
        const envValidation = EnvValidator.validate();
        if (!envValidation.isValid) {
            console.error('Environment validation failed:', envValidation.errors);
            return NextResponse.json(
                { error: 'Environment configuration error', details: envValidation.errors },
                { status: 500 }
            );
        }

        const body = await req.json();
        console.log('Received music generation request:', JSON.stringify(body, null, 2));

        // Validate the request body using Zod schema
        const validatedBody = musicGenerateRequestSchema.parse(body);
        const { composition_plan, prompt, instrumental, duration_seconds } = validatedBody;

        const apiKey = process.env.ELEVENLABS_API_KEY;

        if (!apiKey) {
            return NextResponse.json({ error: 'ELEVENLABS_API_KEY não configurada.' }, { status: 500 });
        }

        console.log('Generating music...', { hasPlan: !!composition_plan, hasPrompt: !!prompt });

        // Construct payload based on mode
        const payload: any = {
            model_id: validatedBody.model_id ?? 'music_v1',
        };

        if (validatedBody.finetune_id) {
            payload.finetune_id = validatedBody.finetune_id;
        }

        if (composition_plan) {
            payload.composition_plan = composition_plan;
        } else if (prompt) {
            payload.prompt = prompt;
            if (duration_seconds) payload.duration_seconds = duration_seconds;
            if (instrumental !== undefined) payload.instrumental = instrumental;
        }

        // Using the correct endpoint for music generation
        const response = await fetch('https://api.elevenlabs.io/v1/music', {
            method: 'POST',
            headers: {
                'xi-api-key': apiKey,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            const errorData = await response.text();
            console.error('ElevenLabs API error:', errorData);
            return NextResponse.json(
                { error: 'Falha ao gerar música da ElevenLabs', details: errorData },
                { status: response.status }
            );
        }

        const audioBuffer = await response.arrayBuffer();

        return new NextResponse(audioBuffer, {
            headers: {
                'Content-Type': 'audio/mpeg',
                'Content-Disposition': 'attachment; filename="generated_track.mp3"',
            },
        });

    } catch (error: unknown) { // Changed 'any' to 'unknown'
        if (error instanceof ZodError) {
            // Handle Zod validation errors
            console.error('Zod validation error:', JSON.stringify(error.flatten(), null, 2));
            return NextResponse.json(
                { error: 'Payload de requisição inválido', details: error.flatten() },
                { status: 400 }
            );
        }
        console.error('Erro ao gerar música:', error);
        return NextResponse.json(
            { error: (error instanceof Error ? error.message : 'Falha interna ao gerar música') },
            { status: 500 }
        );
    }
}
