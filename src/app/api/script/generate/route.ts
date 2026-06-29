import { NextRequest, NextResponse } from 'next/server';

interface CharacterSelections {
    genero?: string;
    faixaEtaria?: string;
    profissao?: string;
    humor?: string;
}

export async function POST(request: NextRequest) {
    try {
        const { context, selections } = await request.json();

        if (!context || typeof context !== 'string') {
            return NextResponse.json(
                { error: 'Context is required' },
                { status: 400 }
            );
        }

        // Build character context for AI prompt
        const characterContext = buildCharacterContext(selections as CharacterSelections);

        // Generate script using AI (placeholder - integrate with OpenAI/ElevenLabs)
        const script = await generateScriptWithAI(context, characterContext);

        return NextResponse.json({ script });
    } catch (error: unknown) { // Changed 'any' to 'unknown'
        console.error('Error generating script:', error);
        return NextResponse.json(
            { error: (error instanceof Error ? error.message : 'Falha interna ao gerar roteiro') },
            { status: 500 }
        );
    }
}

function buildCharacterContext(selections: CharacterSelections): string {
    const parts: string[] = [];

    if (selections.genero) parts.push(`Gênero: ${selections.genero}`);
    if (selections.faixaEtaria) parts.push(`Idade: ${selections.faixaEtaria}`);
    if (selections.profissao) parts.push(`Profissão: ${selections.profissao}`);
    if (selections.humor) parts.push(`Tom: ${selections.humor}`);

    return parts.join(', ');
}

async function generateScriptWithAI(context: string, characterContext: string): Promise<string> {
    // TODO: Integrate with OpenAI API
    // For now, return a simple template-based script

    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
        // Fallback: generate a simple script without AI
        return generateFallbackScript(context);
    }

    try {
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
                        content: `Você é um especialista em criar roteiros para vídeos curtos de 8 segundos em português brasileiro. 
                        
Crie roteiros naturais, conversacionais e engajadores com aproximadamente 25 palavras.
O roteiro deve ser direto, impactante e adequado para um vídeo UGC (User Generated Content) estilo influenciador brasileiro.

Contexto do personagem: ${characterContext}

Regras:
- Exatamente 20-30 palavras
- Tom conversacional e autêntico
- Português brasileiro natural
- Sem hashtags ou emojis
- Foco em engajamento e call-to-action quando apropriado`,
                    },
                    {
                        role: 'user',
                        content: `Crie um roteiro sobre: ${context}`,
                    },
                ],
                temperature: 0.8,
                max_tokens: 100,
            }),
        });

        if (!response.ok) {
            throw new Error('OpenAI API request failed');
        }

        const data = await response.json();
        const script = data.choices[0]?.message?.content?.trim() || '';

        return script || generateFallbackScript(context);
    } catch (error: unknown) { // Changed 'any' to 'unknown'
        console.error('OpenAI API error:', error);
        return generateFallbackScript(context);
    }
}

function generateFallbackScript(context: string): string {
    // Simple fallback script generation
    const templates = [
        `Você sabia que ${context}? Isso pode fazer toda a diferença no seu resultado! Vamos descobrir como juntos!`,
        `${context} - essa é a chave para o sucesso! Deixa eu te mostrar como isso funciona na prática!`,
        `Quer saber o segredo sobre ${context}? É mais simples do que você imagina! Vem comigo!`,
    ];

    const randomTemplate = templates[Math.floor(Math.random() * templates.length)];

    // Ensure it's around 25 words
    const words = randomTemplate.split(' ');
    if (words.length > 30) {
        return words.slice(0, 28).join(' ') + '!';
    }

    return randomTemplate;
}
