import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { env } from '@/lib/env';
import crypto from 'crypto';

import { serverCache } from '@/lib/server-cache';
import { RATE_LIMIT_CONFIG } from '@/lib/config';
import {
  AudioAnalysisSchema,
  AnalysisType,
  getSchemaForType,
  ANALYSIS_TYPES
} from '@/lib/types/audio-analysis';

// Configure route segment to accept larger payloads
export const maxDuration = 60; // 60 seconds timeout for audio processing

// ========================================
// PROMPT GENERATORS
// ========================================

function getPromptForType(type: AnalysisType): string {
  const prompts = {
    standard: `
Analyze this audio file and provide a detailed report in JSON format with the following structure:
{
  "genre": "Main genre and subgenres",
  "vibe": "Mood and atmosphere description",
  "bpm": "Estimated BPM",
  "key": "Estimated Musical Key",
  "instruments": ["List", "of", "instruments"],
  "structure": "Song structure (e.g., Intro, Verse, Chorus)",
  "creative_feedback": "Suggestions for mixing or arrangement",
  "reverse_prompt": "A detailed text prompt that could be used to generate a similar track with an AI music generator. Focus on style, instruments, and mood."
}

Provide accurate and detailed information for each field.`,

    producer: `
Analyze this audio file from a music producer's perspective and provide a detailed report in JSON format:
{
  "genre": "Main genre and subgenres",
  "vibe": "Mood and atmosphere",
  "bpm": "Exact BPM (e.g., 128)",
  "key": "Musical Key (e.g., C minor, G major)",
  "instruments": ["Detailed list of instruments, synths, and sound design elements"],
  "structure": "Detailed song structure with approximate timestamps (e.g., Intro 0:00-0:15, Verse 0:15-0:45)",
  "mixing_analysis": "In-depth analysis of mixing quality: EQ balance, compression usage, reverb/delay application, stereo width, clarity of mix",
  "mastering_notes": "Analysis of mastering: perceived loudness (LUFS estimate if possible), dynamic range, stereo width, frequency balance, limiting/compression artifacts",
  "production_techniques": "Notable production techniques: sidechain compression, layering, automation, vocal processing, sound design tricks",
  "reference_tracks": "Similar tracks or artists that use comparable production techniques",
  "creative_feedback": "Professional suggestions for improvement from a production standpoint",
  "reverse_prompt": "Detailed AI music generation prompt to recreate this production style"
}

Focus on technical production details and provide professional-level insights.`,

    dj: `
Analyze this track from a DJ's perspective and provide a detailed report in JSON format:
{
  "genre": "Genre and sub-genres for cataloging",
  "energy_level": "Energy rating 1-10 (numerical string)",
  "danceability": "How danceable is this track, 1-10 (numerical string)",
  "bpm": "Exact BPM for beatmatching (e.g., 128)",
  "key": "Harmonic key in Camelot notation (e.g., 8A, 5B) AND standard notation (e.g., C minor)",
  "intro_length": "Intro duration (e.g., 16 bars / 30 seconds)",
  "outro_length": "Outro duration (e.g., 16 bars / 30 seconds)",
  "breakdown_points": ["Timestamps of major breakdowns and drops (e.g., 1:32, 2:45)"],
  "mix_in_points": ["Best points to mix in with timestamps (e.g., 0:00 intro, 0:32 after first phrase)"],
  "mix_out_points": ["Best points to mix out with timestamps (e.g., 3:15 outro start, 3:45 final breakdown)"],
  "compatible_genres": ["List of genres that mix well with this track"],
  "mood_tags": ["Emotional/vibe tags for playlist creation (e.g., energetic, dark, uplifting, melodic)"],
  "peak_moment": "Timestamp and description of the track's peak energy moment/main drop",
  "reverse_prompt": "AI music generation prompt for this style"
}

Focus on practical DJ information: mixing points, energy flow, harmonic compatibility, and track selection context.`,

    musician: `
Provide a detailed musical analysis from a music theory and composition perspective in JSON format:
{
  "genre": "Genre classification",
  "key": "Main key and any key changes (e.g., C minor, modulates to Eb major at chorus)",
  "time_signature": "Time signature and any changes (e.g., 4/4, brief 7/8 section in bridge)",
  "tempo": "BPM and classical tempo description (e.g., 120 BPM - Allegro moderato)",
  "chord_progression": "Main chord progressions with analysis (e.g., Verse: i-VI-III-VII, Chorus: i-iv-v-i with secondary dominants)",
  "melody_analysis": "Description of melodic movements, intervals, motifs, range, and melodic development",
  "harmony_analysis": "Harmonic complexity: use of extensions, suspensions, borrowed chords, modal interchange, voice leading techniques",
  "rhythm_patterns": "Notable rhythmic patterns, syncopation, polyrhythms, metric modulation, or unusual rhythmic features",
  "instruments": ["Complete and detailed instrumentation list with orchestration notes"],
  "arrangement": "How instruments are layered, orchestrated, and developed throughout the piece",
  "dynamics": "Dynamic range, dynamic markings implied (pp, mf, ff), crescendos, diminuendos, and dramatic contrasts",
  "form": "Musical form analysis (e.g., AABA, verse-chorus, sonata form, through-composed, rondo)",
  "influences": "Musical influences, similar composers/artists, historical context, style period",
  "composition_techniques": "Notable compositional techniques: counterpoint, development, variation, thematic transformation, etc.",
  "reverse_prompt": "AI music generation prompt for this compositional style"
}

Provide deep musical theory insights suitable for trained musicians and composers.`,
  };

  return prompts[type] || prompts.standard;
}

// ========================================
// API ROUTE HANDLER
// ========================================

export async function POST(request: NextRequest) {
  try {
    // Rate Limiting
    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    const rateLimitKey = `rate-limit:audio:${ip}`;
    const currentUsage = await serverCache.get<number>(rateLimitKey) || 0;

    if (currentUsage >= RATE_LIMIT_CONFIG.MAX_REQUESTS) {
      return NextResponse.json(
        { error: 'Limite de requisições excedido. Por favor, tente novamente mais tarde.' },
        { status: 429 }
      );
    }

    await serverCache.set(rateLimitKey, currentUsage + 1, RATE_LIMIT_CONFIG.WINDOW_MS / 1000);

    // Extract parameters
    const searchParams = request.nextUrl.searchParams;
    const analysisTypeParam = searchParams.get('analysisType') || 'standard';

    // Validate analysis type
    const analysisType = Object.values(ANALYSIS_TYPES).includes(analysisTypeParam as AnalysisType)
      ? (analysisTypeParam as AnalysisType)
      : 'standard';

    // Get content type and validate
    const contentType = request.headers.get('content-type') || '';
    const validTypes = ['audio/mpeg', 'audio/wav', 'audio/x-m4a', 'audio/ogg', 'audio/mp4'];

    if (!validTypes.some(type => contentType.includes(type))) {
      return NextResponse.json(
        { error: 'Tipo de arquivo inválido. Por favor, envie MP3, WAV, M4A ou OGG.' },
        { status: 400 }
      );
    }

    // Read body as buffer
    const arrayBuffer = await request.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (buffer.length === 0) {
      return NextResponse.json(
        { error: 'Nenhum arquivo fornecido ou arquivo vazio' },
        { status: 400 }
      );
    }

    // Mock a File object for logging/cache key (name is not available in raw body unless passed in header, but we can use hash)
    const fileSize = buffer.length;

    // Validate file size (10MB limit - increased for better quality)
    const MAX_SIZE = 10 * 1024 * 1024; // 10MB
    if (fileSize > MAX_SIZE) {
      return NextResponse.json(
        { error: 'Tamanho do arquivo excede o limite de 10MB. Use a compressão automática no upload.' },
        { status: 413 }
      );
    }

    // Initialize Gemini
    const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY!);
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-exp" });

    // Convert file to base64
    const base64Audio = buffer.toString('base64');

    // Generate Cache Key (Hash of file content + analysis type)
    const fileHash = crypto.createHash('md5').update(buffer).digest('hex');
    const cacheKey = `analysis:${analysisType}:${fileHash}`;

    // Check Cache
    const cachedAnalysis = await serverCache.get<any>(cacheKey);
    if (cachedAnalysis) {
      console.log(`Returning cached ${analysisType} analysis for hash:`, fileHash);
      return NextResponse.json(cachedAnalysis);
    }

    // Get prompt for analysis type
    const prompt = getPromptForType(analysisType);

    console.log(`Analyzing audio with type: ${analysisType}, hash: ${fileHash}`);

    // Retry Logic
    let result;
    let retries = 3;
    while (retries > 0) {
      try {
        result = await model.generateContent([
          prompt,
          {
            inlineData: {
              mimeType: contentType,
              data: base64Audio
            }
          }
        ]);
        break; // Success
      } catch (error) {
        retries--;
        console.warn(`Gemini API failed, retries left: ${retries}`, error);
        if (retries === 0) throw error;
        await new Promise(resolve => setTimeout(resolve, 1000 * (4 - retries))); // Exponential backoff (1s, 2s, 3s)
      }
    }

    const response = await result!.response;
    const text = response.text();

    // Clean up JSON if Gemini wraps it in markdown code blocks
    const jsonString = text.replace(/```json\n|\n```/g, '').trim();

    try {
      const rawAnalysis = JSON.parse(jsonString);

      // Inject the type field for discriminated union validation
      rawAnalysis.type = analysisType;

      // Get the appropriate schema and validate
      const schema = getSchemaForType(analysisType);
      const analysis = schema.parse(rawAnalysis);

      // Cache the result (TTL: 24 hours)
      await serverCache.set(cacheKey, analysis, 24 * 60 * 60);

      console.log(`${analysisType} analysis completed successfully`);

      return NextResponse.json(analysis);
    } catch (e) {
      console.error('Falha ao processar ou validar resposta do Gemini:', text, e);
      return NextResponse.json({
        error: 'Falha ao processar resultados da análise',
        details: e instanceof Error ? e.message : 'Erro desconhecido',
        raw: text
      }, { status: 500 });
    }

  } catch (error: unknown) {
    console.error('Erro ao analisar áudio:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Erro interno do servidor' },
      { status: 500 }
    );
  }
}
