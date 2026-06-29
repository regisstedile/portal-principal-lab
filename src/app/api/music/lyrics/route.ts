import { NextRequest, NextResponse } from 'next/server';

// Define the type for selections, consistent with MusicGeneratorState['selections']
interface MusicSelections {
    genre?: string;
    vibe?: string;
    bpm?: string;
    duration?: string;
    lyrics?: string;
}

export async function POST(request: NextRequest) {
    try {
        const { theme, selections } = await request.json();

        if (!theme || typeof theme !== 'string') {
            return NextResponse.json(
                { error: 'Theme is required' },
                { status: 400 }
            );
        }

        // Build music context for AI prompt
        const musicContext = buildMusicContext(selections as MusicSelections);

        // Generate lyrics using AI
        const lyrics = await generateLyricsWithAI(theme, musicContext, selections as MusicSelections);

        return NextResponse.json({ lyrics });
    } catch (error: unknown) { // Changed 'any' to 'unknown'
        console.error('Error generating lyrics:', error);
        return NextResponse.json(
            { error: (error instanceof Error ? error.message : 'Falha interna ao gerar letras') },
            { status: 500 }
        );
    }
}

function buildMusicContext(selections: MusicSelections): string {
    const parts: string[] = [];

    if (selections.genre) parts.push(`Gênero: ${selections.genre}`);
    if (selections.vibe) parts.push(`Vibe: ${selections.vibe}`);
    if (selections.bpm) parts.push(`BPM: ${selections.bpm}`);
    if (selections.duration) parts.push(`Duração: ${selections.duration}s`);

    return parts.join(', ');
}

function getGenreStyle(genre?: string): string {
    const styles: Record<string, string> = {
        'minimal-techno': 'repetitivo e hipnótico, palavras minimalistas',
        'melodic-techno': 'emocional e progressivo, letras introspectivas',
        'hard-techno': 'agressivo e industrial, palavras impactantes',
        'deep-house': 'groovy e soulful, letras sensuais',
        'tech-house': 'dançante e funky, letras energéticas',
        'psytrance': 'psicodélico e transcendental, palavras místicas',
        'dnb': 'rápido e intenso, letras urbanas',
        'ambient': 'atmosférico e contemplativo, palavras poéticas',
    };

    return styles[genre || ''] || 'estilo livre';
}

function getVocalStyle(genre?: string): string {
    const vocalStyles: Record<string, string> = {
        'minimal-techno': 'spoken word minimalista',
        'melodic-techno': 'vocal melódico',
        'hard-techno': 'rap agressivo ou chant',
        'deep-house': 'singing soulful',
        'tech-house': 'vocal samples e hooks',
        'psytrance': 'chant mantras',
        'dnb': 'rap rápido ou vocal samples',
        'ambient': 'vocal etéreo ou sem letra',
    };

    return vocalStyles[genre || ''] || 'vocal melódico';
}

async function generateLyricsWithAI(theme: string, musicContext: string, selections: MusicSelections): Promise<string> {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
        // Fallback: generate template-based lyrics
        return generateFallbackLyrics(theme, selections);
    }

    try {
        const genreStyle = getGenreStyle(selections.genre);
        const vocalStyle = getVocalStyle(selections.genre);
        const duration = parseInt(selections.duration?.toString() || '180'); // Safely convert duration to string then parse

        // Calculate structure based on duration
        const structure = getStructure(duration);

        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
                model: 'gpt-4',
                messages: [
                    {
                        role: 'system',
                        content: `Você é um letrista profissional especializado em música eletrônica.

Crie letras estruturadas para música eletrônica seguindo estas diretrizes:

Contexto Musical: ${musicContext}
Estilo de Letra: ${genreStyle}
Estilo Vocal: ${vocalStyle}
Estrutura: ${structure}

Regras:
- Letras em PORTUGUÊS BRASILEIRO
- Estilo ${genreStyle}
- Adequado para ${vocalStyle}
- Estrutura clara com [INTRO], [VERSE 1], [BUILD-UP], [DROP], etc.
- Timing apropriado para ${duration} segundos
- Letras que funcionem bem com música eletrônica (repetições, hooks, frases curtas)
- Evite clichês óbvios
- Foco em imagens e sensações

Formato de saída:
[INTRO]
(letras ou indicação de instrumental)

[VERSE 1]
(letras)

[BUILD-UP]
(letras ou indicação)

[DROP]
(hook principal)

etc.`,
                    },
                    {
                        role: 'user',
                        content: `Crie letras sobre: ${theme}`,
                    },
                ],
                temperature: 0.9,
                max_tokens: 800,
            }),
        });

        if (!response.ok) {
            throw new Error('OpenAI API request failed');
        }

        const data = await response.json();
        const lyrics = data.choices[0]?.message?.content?.trim() || '';

        return lyrics || generateFallbackLyrics(theme, selections);
    } catch (error: unknown) { // Changed 'any' to 'unknown'
        console.error('OpenAI API error:', error);
        return generateFallbackLyrics(theme, selections);
    }
}

function getStructure(duration: number): string {
    if (duration <= 60) {
        return 'INTRO (8s) → VERSE (24s) → DROP (28s)';
    } else if (duration <= 120) {
        return 'INTRO (8s) → VERSE 1 (32s) → BUILD-UP (16s) → DROP (32s) → OUTRO (32s)';
    } else if (duration <= 180) {
        return 'INTRO (16s) → VERSE 1 (32s) → BUILD-UP (16s) → DROP (32s) → VERSE 2 (32s) → FINAL DROP (32s) → OUTRO (20s)';
    } else {
        return 'INTRO (16s) → VERSE 1 (48s) → BUILD-UP (16s) → DROP (48s) → BREAKDOWN (32s) → VERSE 2 (48s) → FINAL DROP (64s) → OUTRO (28s)';
    }
}

function generateFallbackLyrics(theme: string, selections: MusicSelections): string {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const genre = selections.genre || 'electronic';
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const vibe = selections.vibe || 'energetic';

    // Simple template-based lyrics
    const templates = [
        `[INTRO]
(Instrumental)

[VERSE 1]
${theme} chamando
Nas batidas do coração
Ritmo que não para
Pura transformação

[BUILD-UP]
Sente a energia subir
Deixa o som te conduzir

[DROP]
${theme.toUpperCase()}
${theme.toUpperCase()}
Liberdade no ar
${theme.toUpperCase()}

[VERSE 2]
Luzes na escuridão
Movimento sem parar
${theme} em evolução
Vem comigo viajar

[FINAL DROP]
${theme.toUpperCase()}
${theme.toUpperCase()}
Até o amanhecer
${theme.toUpperCase()}

[OUTRO]
(Instrumental fade)`,

        `[INTRO]
(Atmospheric pads)

[VERSE 1]
No silêncio da noite
${theme} desperta
Batida que conecta
Alma sempre alerta

[BUILD-UP]
Mais alto, mais forte
Sem limite, sem norte

[DROP]
${theme} - pura emoção
${theme} - nossa canção
${theme} - transformação
${theme} - libertação

[BREAKDOWN]
(Minimal beats)

[VERSE 2]
Cada nota uma história
${theme} em memória
Dançando até o fim
Esse som dentro de mim

[FINAL DROP]
${theme} - pura emoção
${theme} - nossa canção

[OUTRO]
(Gradual fade)`,
    ];

    return templates[Math.floor(Math.random() * templates.length)];
}
