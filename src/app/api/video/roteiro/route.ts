import { NextResponse } from 'next/server';

const FORMATOS: Record<string, { duracao: number; cenas: number; ratio: string; resolution: string; descricao: string }> = {
  comercial: { duracao: 30, cenas: 5,  ratio: '16:9', resolution: '720p',  descricao: 'Comercial profissional 30s' },
  short:     { duracao: 45, cenas: 6,  ratio: '9:16', resolution: '720p',  descricao: 'Short/Reels vertical 45s' },
  filme:     { duracao: 90, cenas: 10, ratio: '16:9', resolution: '1080p', descricao: 'Mini-filme cinematográfico 90s' },
  produto:   { duracao: 20, cenas: 4,  ratio: '16:9', resolution: '720p',  descricao: 'Demo de produto 20s' },
};

export async function POST(req: Request) {
  const { briefing, tipo } = await req.json();
  const fmt = FORMATOS[tipo] ?? FORMATOS.comercial;

  const prompt = `Você é um diretor criativo especialista em vídeos comerciais e cinematográficos.

BRIEFING:
- Produto/Tema: ${briefing.produto}
- Mensagem-chave: ${briefing.mensagem_chave}
- Público: ${briefing.publico}
- Tom/Estilo: ${briefing.tom}
- Tipo: ${tipo} (${fmt.duracao}s total, ${fmt.cenas} cenas, formato ${fmt.ratio})

METODOLOGIA (Chesnokov):
1. Defina o IKR (resultado ideal que o espectador deve sentir/fazer após o vídeo)
2. Crie um roteiro com exatamente ${fmt.cenas} cenas cinematográficas
3. Cada cena tem: duração, narração (voice over em ${briefing.idioma}), prompt visual para Seedance/AI

Responda APENAS com JSON válido no formato:
{
  "ikr": "O espectador deve... (1 frase)",
  "titulo": "Título do vídeo",
  "genero_musical": "ex: cinematic orchestral, emotional, corporate",
  "mood_geral": "ex: inspirador, tenso, alegre",
  "cenas": [
    {
      "numero": 1,
      "duracao_segundos": 6,
      "descricao": "O que acontece visualmente",
      "narracao": "Texto falado em ${briefing.idioma} (max 2 frases curtas)",
      "prompt_visual": "Prompt em inglês para gerador de vídeo AI: descreva cena cinematográfica, câmera, iluminação, mood, 4K",
      "tipo_cena": "abertura|desenvolvimento|climax|pack_shot|encerramento"
    }
  ],
  "pack_shot": {
    "descricao": "Cena final com logo/produto",
    "texto_cta": "Call to action (ex: Acesse allged.com.br)"
  }
}

Soma das durações deve ser ${fmt.duracao}s. Seja cinematográfico e específico nos prompts visuais.`;

  try {
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 2500,
        temperature: 0.7,
      }),
    });

    if (!r.ok) throw new Error(`OpenAI ${r.status}`);

    const data = await r.json();
    const content: string = data.choices[0].message.content;
    const match = content.match(/\{[\s\S]*\}/);
    const roteiro = JSON.parse(match ? match[0] : content);

    return NextResponse.json({ ok: true, roteiro, fmt });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
