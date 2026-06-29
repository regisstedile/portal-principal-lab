import { genreTemplates, GenreTemplateId } from './instrument-templates';

export interface MusicPromptParams {
    genre: string;
    vibe: string;
    bpm: string;
    duration: string;
}

export function generateMusicPrompt({ genre, vibe, bpm, duration }: MusicPromptParams): string {
    const template = genreTemplates[genre as GenreTemplateId];

    let specificInstructions = '';

    if (template) {
        specificInstructions = `
4. GENRE-SPECIFIC GUIDELINES (${template.name}):
   - Mixing Philosophy: ${template.mixingPhilosophy.join('; ')}
   - Typical Structure: ${template.arrangementStructure.map(s => `${s.section} (${s.elements.join(', ')})`).join(' -> ')}
        `.trim();
    }

    return `
You are an expert electronic music producer creating a composition plan for ElevenLabs.

GENRE: ${genre}
ATMOSPHERE: ${vibe}
TEMPO: ${bpm}
TARGET DURATION: ${duration}

COMPOSITION REQUIREMENTS:

1. STRUCTURE:
   - Create a dynamic arrangement suitable for the genre (e.g., Intro, Build-up, Drop, Breakdown, Outro).
   - Ensure section durations are balanced.

2. TECHNICAL SPECIFICATIONS:
   - Use precise electronic music terminology in the 'lines'.
   - Specify instrument roles: kick patterns (e.g., 4/4, broken beat), bass movement (e.g., rolling, acid, sub), hi-hat rhythms.
   - Describe sound design: synth textures, pad layers, FX chains (reverb, delay, sidechain).
   - Mention automation: filter sweeps, riser tension, volume drops.

3. ENERGY PROGRESSION:
   - Ensure the 'positive_local_styles' reflect the energy level of each section (e.g., "atmospheric" for Intro, "aggressive" for Drop).
   - Define the dynamic range evolution.

${specificInstructions}

OUTPUT FORMAT: JSON with sections containing:
- section_name, duration_ms
- positive_local_styles, negative_local_styles
- lines: array of detailed technical instructions
    `.trim();
}
