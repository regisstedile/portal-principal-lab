import { NextRequest, NextResponse } from 'next/server';
import { planRequestSchema, CompositionPlanResponse } from '@/lib/validation/music-api';
import { ZodError } from 'zod';
import { serverCache } from '@/lib/server-cache';

export const maxDuration = 120; // ElevenLabs music plan pode demorar até 2 min

async function loadProjectContext(origin: string): Promise<{ enriched_prompt: string; suggested_bpm: number; suggested_key: string } | null> {
    try {
        const res = await fetch(`${origin}/api/music/context`, { signal: AbortSignal.timeout(8000) });
        if (!res.ok) return null;
        return await res.json();
    } catch {
        return null;
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();

        const { prompt, duration } = planRequestSchema.parse(body);

        // Consume unified intelligence layer — replaces local loadStyleDnaContext()
        const ctx = await loadProjectContext(req.nextUrl.origin);

        // Combine: context base + user intent
        let enrichedPrompt: string;
        if (ctx?.enriched_prompt && prompt) {
            enrichedPrompt = `${ctx.enriched_prompt}\n\nUser intent: ${prompt}`;
        } else if (ctx?.enriched_prompt) {
            enrichedPrompt = ctx.enriched_prompt;
        } else {
            enrichedPrompt = prompt; // fallback: context unavailable
        }

        if (ctx) {
            console.log('Context loaded:', { key: ctx.suggested_key, bpm: ctx.suggested_bpm });
        } else {
            console.warn('Context unavailable — using raw prompt');
        }

        const cacheKey = `plan:${JSON.stringify({ prompt: enrichedPrompt, duration })}`;

        const cachedPlan = await serverCache.get(cacheKey);
        if (cachedPlan) {
            console.log('Serving plan from server cache');
            return NextResponse.json(cachedPlan as CompositionPlanResponse);
        }

        const apiKey = process.env.ELEVENLABS_API_KEY;
        if (!apiKey) {
            return NextResponse.json({ error: 'ELEVENLABS_API_KEY não configurada.' }, { status: 500 });
        }

        const durationMs = duration * 1000;

        console.log('Creating composition plan:', { promptLength: enrichedPrompt.length, durationMs });

        const response = await fetch('https://api.elevenlabs.io/v1/music/plan', {
            method: 'POST',
            headers: {
                'xi-api-key': apiKey,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                prompt: enrichedPrompt,
                music_length_ms: durationMs,
                model_id: 'music_v1',
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            console.error('ElevenLabs API error:', errorData);
            return NextResponse.json(
                { error: 'Failed to generate plan', details: errorData },
                { status: response.status }
            );
        }

        const plan = await response.json() as CompositionPlanResponse;

        await serverCache.set(cacheKey, plan);

        console.log('Plan created successfully');
        return NextResponse.json(plan);

    } catch (error: unknown) {
        if (error instanceof ZodError) {
            return NextResponse.json(
                { error: 'Dados inválidos', details: error.flatten() },
                { status: 400 }
            );
        }
        console.error('Error generating composition plan:', error);
        return NextResponse.json(
            { error: (error instanceof Error ? error.message : 'Falha interna ao gerar plano') },
            { status: 500 }
        );
    }
}
