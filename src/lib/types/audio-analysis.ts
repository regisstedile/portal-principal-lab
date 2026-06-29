import { z } from 'zod';

// ========================================
// ANALYSIS TYPE DEFINITIONS
// ========================================

export const ANALYSIS_TYPES = {
  STANDARD: 'standard',
  PRODUCER: 'producer',
  DJ: 'dj',
  MUSICIAN: 'musician',
} as const;

export type AnalysisType = typeof ANALYSIS_TYPES[keyof typeof ANALYSIS_TYPES];

// ========================================
// STANDARD ANALYSIS SCHEMA
// ========================================

export const StandardAnalysisSchema = z.object({
  type: z.literal('standard'),
  genre: z.string().describe("Main genre and subgenres"),
  vibe: z.string().describe("Mood and atmosphere description"),
  bpm: z.string().describe("Estimated BPM"),
  key: z.string().describe("Estimated Musical Key"),
  instruments: z.array(z.string()).describe("List of detected instruments"),
  structure: z.string().describe("Song structure (e.g., Intro, Verse, Chorus)"),
  creative_feedback: z.string().describe("Suggestions for mixing or arrangement"),
  reverse_prompt: z.string().describe("A detailed text prompt for AI music generation"),
});

// ========================================
// PRODUCER ANALYSIS SCHEMA
// ========================================

export const ProducerAnalysisSchema = z.object({
  type: z.literal('producer'),
  genre: z.string().describe("Main genre and subgenres"),
  vibe: z.string().describe("Mood and atmosphere"),
  bpm: z.string().describe("Exact BPM if detectable"),
  key: z.string().describe("Musical Key (e.g., C minor, G major)"),
  instruments: z.array(z.string()).describe("Detailed list of instruments and synths"),
  structure: z.string().describe("Detailed song structure with timestamps"),
  mixing_analysis: z.string().describe("Analysis of mixing quality, EQ, compression, reverb usage"),
  mastering_notes: z.string().describe("Loudness, dynamic range, stereo width analysis"),
  production_techniques: z.string().describe("Notable production techniques used"),
  reference_tracks: z.string().describe("Similar tracks or artists for reference"),
  creative_feedback: z.string().describe("Professional suggestions for improvement"),
  reverse_prompt: z.string().describe("AI music generation prompt to recreate this style"),
});

// ========================================
// DJ ANALYSIS SCHEMA
// ========================================

export const DJAnalysisSchema = z.object({
  type: z.literal('dj'),
  genre: z.string().describe("Genre and sub-genres for cataloging"),
  energy_level: z.string().describe("Energy rating 1-10"),
  danceability: z.string().describe("How danceable is this track (1-10)"),
  bpm: z.string().describe("Exact BPM for beatmatching"),
  key: z.string().describe("Harmonic key in Camelot notation (e.g., 8A, 5B) or standard notation"),
  intro_length: z.string().describe("Intro duration in seconds/bars"),
  outro_length: z.string().describe("Outro duration in seconds/bars"),
  breakdown_points: z.array(z.string()).describe("Timestamps of breakdowns and drops"),
  mix_in_points: z.array(z.string()).describe("Best points to mix in (timestamp)"),
  mix_out_points: z.array(z.string()).describe("Best points to mix out (timestamp)"),
  compatible_genres: z.array(z.string()).describe("Genres that mix well with this"),
  mood_tags: z.array(z.string()).describe("Emotional tags for playlist creation"),
  peak_moment: z.string().describe("Timestamp of the track's peak/drop"),
  reverse_prompt: z.string().describe("AI music generation prompt"),
});

// ========================================
// MUSICIAN ANALYSIS SCHEMA
// ========================================

export const MusicianAnalysisSchema = z.object({
  type: z.literal('musician'),
  genre: z.string().describe("Genre classification"),
  key: z.string().describe("Main key and any key changes"),
  time_signature: z.string().describe("Time signature (e.g., 4/4, 3/4, 7/8)"),
  tempo: z.string().describe("BPM and tempo description (Allegro, Andante, etc.)"),
  chord_progression: z.string().describe("Main chord progressions used"),
  melody_analysis: z.string().describe("Description of melodic movements and intervals"),
  harmony_analysis: z.string().describe("Harmonic complexity and techniques"),
  rhythm_patterns: z.string().describe("Notable rhythmic patterns or polyrhythms"),
  instruments: z.array(z.string()).describe("Complete instrumentation list"),
  arrangement: z.string().describe("How instruments are layered and arranged"),
  dynamics: z.string().describe("Dynamic range and variations"),
  form: z.string().describe("Musical form (AABA, verse-chorus, through-composed)"),
  influences: z.string().describe("Musical influences or similar artists"),
  composition_techniques: z.string().describe("Notable compositional techniques"),
  reverse_prompt: z.string().describe("AI music generation prompt"),
});

// ========================================
// DISCRIMINATED UNION TYPE
// ========================================

export const AudioAnalysisSchema = z.discriminatedUnion('type', [
  StandardAnalysisSchema,
  ProducerAnalysisSchema,
  DJAnalysisSchema,
  MusicianAnalysisSchema,
]);

export type StandardAnalysis = z.infer<typeof StandardAnalysisSchema>;
export type ProducerAnalysis = z.infer<typeof ProducerAnalysisSchema>;
export type DJAnalysis = z.infer<typeof DJAnalysisSchema>;
export type MusicianAnalysis = z.infer<typeof MusicianAnalysisSchema>;

export type AudioAnalysis = z.infer<typeof AudioAnalysisSchema>;

// ========================================
// HELPER FUNCTIONS
// ========================================

export function getSchemaForType(type: AnalysisType) {
  switch (type) {
    case 'standard':
      return StandardAnalysisSchema;
    case 'producer':
      return ProducerAnalysisSchema;
    case 'dj':
      return DJAnalysisSchema;
    case 'musician':
      return MusicianAnalysisSchema;
    default:
      return StandardAnalysisSchema;
  }
}

export const ANALYSIS_TYPE_LABELS = {
  standard: 'Análise Padrão',
  producer: 'Análise de Produção',
  dj: 'Análise para DJ',
  musician: 'Análise Musical',
} as const;

export const ANALYSIS_TYPE_DESCRIPTIONS = {
  standard: 'Visão geral do gênero, vibe, estrutura e sugestões criativas',
  producer: 'Análise detalhada de produção com insights de mixagem, masterização e técnicas',
  dj: 'Análise focada em DJ com níveis de energia, pontos de mixagem e compatibilidade harmônica',
  musician: 'Análise detalhada de teoria musical incluindo harmonia, melodia e composição',
} as const;
