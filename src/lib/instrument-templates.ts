// Instrument Templates baseados em projetos profissionais de Ableton Live
// Inspirado em: PML - Organica 3 - Anthea (122 BPM, Organic/Melodic House)

import { Instrument } from './types/instrument';

export interface InstrumentLayer {
    id: string;
    name: string;
    category: Instrument['category'];
    description: string;
    technicalSpecs: string[];
    processingChain: string[];
    automationSuggestions: string[];
}

export interface InstrumentGroup {
    id: string;
    name: string;
    emoji: string;
    layers: InstrumentLayer[];
    mixingNotes: string[];
}

// 🥁 DRUMS GROUP
export const drumsGroup: InstrumentGroup = {
    id: 'drums',
    name: 'Drums',
    emoji: '🥁',
    layers: [
        {
            id: 'kick-low',
            name: 'Kick (Low Layer)',
            category: 'kick',
            description: 'Sub-bass kick for weight and low-end foundation',
            technicalSpecs: [
                '40-60Hz fundamental frequency',
                'Short decay (200-300ms)',
                'Sidechain source for all melodic elements',
                'No harmonics above 150Hz',
            ],
            processingChain: [
                'EQ: High-pass at 30Hz, boost at 50Hz',
                'Compression: Fast attack (1ms), medium release (100ms)',
                'Saturation: Subtle for warmth',
            ],
            automationSuggestions: [
                'Volume automation for energy curve',
                'Filter cutoff for build-ups',
            ],
        },
        {
            id: 'kick-high',
            name: 'Kick (High Layer)',
            category: 'kick',
            description: 'Mid-range kick for punch and transient definition',
            technicalSpecs: [
                '150-500Hz body range',
                '2-5kHz click/beater',
                'Sharp attack (<1ms)',
                'Layered with low kick for full spectrum',
            ],
            processingChain: [
                'EQ: Cut below 100Hz, boost at 200Hz and 3kHz',
                'Transient shaper: Enhance attack',
                'Light compression for consistency',
            ],
            automationSuggestions: [
                'Pitch envelope for dynamic feel',
                'Reverb send for drops',
            ],
        },
        {
            id: 'top-loop',
            name: 'Top Loop',
            category: 'hihat',
            description: 'High-frequency percussion loop for groove and texture',
            technicalSpecs: [
                'Shakers, hi-hats, tambourine blend',
                '8-16kHz frequency range',
                'Stereo width: 60-80%',
                'Subtle swing/humanization',
            ],
            processingChain: [
                'EQ: High-pass at 8kHz',
                'Stereo widener',
                'Reverb: Small room (20-30% wet)',
                'Compression: Gentle ratio (2:1)',
            ],
            automationSuggestions: [
                'Filter sweep for transitions',
                'Volume automation for dynamics',
                'Reverb send automation',
            ],
        },
        {
            id: 'perc-loop',
            name: 'Perc Loop',
            category: 'perc',
            description: 'Mid-range percussion loop for rhythmic complexity',
            technicalSpecs: [
                'Congas, bongos, toms',
                '200Hz-4kHz range',
                'Organic/acoustic texture',
                'Syncopated rhythm',
            ],
            processingChain: [
                'EQ: Notch at kick frequency (50Hz)',
                'Compression: Medium ratio (4:1)',
                'Sidechain to kick (subtle)',
                'Saturation for warmth',
            ],
            automationSuggestions: [
                'Send to delay for fills',
                'Pan automation for movement',
            ],
        },
        {
            id: 'conga-loop',
            name: 'Conga Loop',
            category: 'perc',
            description: 'Organic conga pattern for Afro/Latin groove',
            technicalSpecs: [
                'Natural timbre, no quantization',
                '150-800Hz fundamental',
                'Dynamic velocity variation',
                'Polyrhythmic pattern',
            ],
            processingChain: [
                'EQ: Boost at 400Hz (body), cut at 250Hz (mud)',
                'Light compression (3:1)',
                'Reverb: Medium room',
            ],
            automationSuggestions: [
                'Volume automation for build-ups',
                'Filter cutoff for breakdowns',
            ],
        },
        {
            id: 'fills',
            name: 'Fills',
            category: 'perc',
            description: 'Transitional drum fills for section changes',
            technicalSpecs: [
                'Toms, crashes, rolls',
                'Sparse placement (every 8/16 bars)',
                'High energy, wide stereo',
            ],
            processingChain: [
                'Reverb: Large hall (50% wet)',
                'Delay: 1/4 note dotted',
                'Compression: Parallel (NY style)',
            ],
            automationSuggestions: [
                'Reverb decay time automation',
                'Pitch bend for tension',
            ],
        },
        {
            id: 'white-noise-riser',
            name: 'White Noise Riser',
            category: 'fx',
            description: 'Tension-building riser for drops',
            technicalSpecs: [
                'Filtered white/pink noise',
                '2-4 bar duration',
                'Filter sweep: 100Hz → 10kHz',
                'Volume crescendo',
            ],
            processingChain: [
                'High-pass filter (automated)',
                'Reverb: Increasing wet signal',
                'Saturation: Increasing drive',
            ],
            automationSuggestions: [
                'Filter cutoff (critical)',
                'Reverb wet amount',
                'Volume envelope',
            ],
        },
    ],
    mixingNotes: [
        'Group compression: 4:1 ratio, slow attack',
        'Parallel saturation for glue',
        'High-pass at 30Hz to remove rumble',
        'Sidechain all melodic elements to kick',
    ],
};

// 🎹 MELODICS GROUP
export const melodicsGroup: InstrumentGroup = {
    id: 'melodics',
    name: 'All Melodics',
    emoji: '🎹',
    layers: [
        {
            id: 'bass',
            name: 'Bass',
            category: 'bass',
            description: 'Sub-bass foundation, deep and rolling',
            technicalSpecs: [
                '40-150Hz range',
                'Sine wave or triangle wave base',
                'Subtle movement (filter modulation)',
                'Sidechained to kick (4:1, fast attack)',
            ],
            processingChain: [
                'EQ: Cut at kick frequency (50Hz notch)',
                'Compression: Heavy (8:1), slow release',
                'Saturation: Gentle harmonic richness',
                'Sidechain compression (kick trigger)',
            ],
            automationSuggestions: [
                'Filter cutoff for energy progression',
                'Octave automation for drops',
                'Distortion amount for intensity',
            ],
        },
        {
            id: 'diva-synth',
            name: 'Diva (u-he Diva)',
            category: 'synth',
            description: 'Rich analog-modeled synth for mid-bass and leads',
            technicalSpecs: [
                'Oscillator: Sawtooth + Square blend',
                'Filter: Moog ladder (24dB/oct)',
                'Unison: 3-5 voices, detune 10-20%',
                'Envelope: Slow attack (50-100ms) for pads',
            ],
            processingChain: [
                'EQ: Cut below 100Hz, boost at 1-2kHz (presence)',
                'Chorus: Subtle stereo width',
                'Reverb send: 20-30%',
            ],
            automationSuggestions: [
                'Filter resonance for sweeps',
                'Unison detune for thickness',
                'LFO rate for modulation intensity',
            ],
        },
        {
            id: 'main-melody',
            name: 'Main Melody',
            category: 'melodic',
            description: 'Lead melodic hook, memorable and expressive',
            technicalSpecs: [
                'Monophonic or legato portamento',
                '500Hz-4kHz range',
                'Dynamic velocity variation',
                'Call-and-response phrasing',
            ],
            processingChain: [
                'EQ: Notch at bass frequency, boost at 2kHz',
                'Delay: 1/8 note, 30% feedback',
                'Reverb: Medium hall (subtle)',
                'Compression: 3:1, medium attack',
            ],
            automationSuggestions: [
                'Filter cutoff for emotional swells',
                'Delay feedback for echoes',
                'Vibrato depth for expression',
            ],
        },
        {
            id: 'melody-layer',
            name: 'Melody Layer',
            category: 'melodic',
            description: 'Harmonic support for main melody (octave/fifth)',
            technicalSpecs: [
                'Doubles main melody (octave up or harmonized)',
                'Softer/airier timbre',
                'Lower in mix (-6dB vs main)',
                'Stereo offset (pan 20-30% opposite)',
            ],
            processingChain: [
                'EQ: High-pass at 1kHz (thin it out)',
                'Reverb: More wet (40-50%)',
                'Chorus: Wide stereo',
            ],
            automationSuggestions: [
                'Volume automation (swell in chorus)',
                'Pan automation for movement',
            ],
        },
        {
            id: 'bubble-synth',
            name: 'Bubble Synth',
            category: 'synth',
            description: 'Percussive pluck for rhythmic texture',
            technicalSpecs: [
                'Short decay (100-200ms)',
                'High-pass filtered (800Hz+)',
                '16th note pattern or arpeggiated',
                'Syncopated rhythm',
            ],
            processingChain: [
                'EQ: High-pass at 800Hz',
                'Ping-pong delay: 1/16 note',
                'Light compression for consistency',
            ],
            automationSuggestions: [
                'Filter cutoff for groove variation',
                'Delay wet amount for fills',
            ],
        },
        {
            id: 'arp',
            name: 'Arp',
            category: 'synth',
            description: 'Arpeggiated synth for movement and energy',
            technicalSpecs: [
                'Ascending or random pattern',
                '1/8 or 1/16 note resolution',
                'Gated or plucked sound',
                'Synced to tempo',
            ],
            processingChain: [
                'EQ: Scoop mids (notch at 500Hz)',
                'Reverb: Large space (30%)',
                'Stereo width: 80-100%',
            ],
            automationSuggestions: [
                'Filter cutoff for build-ups (critical)',
                'Arp range (octave spread)',
                'Gate length for tightness',
            ],
        },
        {
            id: 'harmony-layer',
            name: 'Harmony Layer',
            category: 'pad',
            description: 'Lush pad for harmonic foundation',
            technicalSpecs: [
                'Wide stereo image (100%)',
                'Slow attack (200-500ms)',
                'Long release (2-4s)',
                'Root, third, fifth voicing',
            ],
            processingChain: [
                'EQ: Cut below 200Hz, boost at 5kHz (air)',
                'Reverb: Cathedral (50% wet)',
                'Chorus: Lush (3-4 voices)',
            ],
            automationSuggestions: [
                'Volume swells for emotional peaks',
                'Filter cutoff for darkness/brightness',
                'Reverb wet for depth variation',
            ],
        },
    ],
    mixingNotes: [
        'Group EQ: Notch at kick frequency (50Hz)',
        'Sidechain all elements to kick (except bass lead)',
        'Parallel compression for thickness',
        'Mid-side EQ: Widen highs, mono the bass',
    ],
};

// 🎤 VOCALS GROUP
export const vocalsGroup: InstrumentGroup = {
    id: 'vocals',
    name: 'Vocal Stuff',
    emoji: '🎤',
    layers: [
        {
            id: 'vocal-fx',
            name: 'Vocal FX (MIDI)',
            category: 'vocal',
            description: 'Processed vocal chops and formant shifts',
            technicalSpecs: [
                'Formant shifting: -200 to +400 cents',
                'Chopped/sliced rhythm',
                'Heavy effects processing',
                'Rhythmic placement (offbeat)',
            ],
            processingChain: [
                'Vocoder or formant shifter',
                'Reverb: Large hall (60% wet)',
                'Delay: 1/4 note, 50% feedback',
                'Bitcrusher/distortion for texture',
            ],
            automationSuggestions: [
                'Formant shift amount',
                'Reverb wet for space variation',
                'Delay feedback for echo trails',
            ],
        },
        {
            id: 'vocal-one-shot',
            name: 'Vocal One Shot (Audio)',
            category: 'vocal',
            description: 'Impact vocal samples for transitions',
            technicalSpecs: [
                'Short phrases or words',
                'Placed at key moments (drop, breakdown)',
                'Heavily processed (reverb, delay)',
                'Pitched to track key',
            ],
            processingChain: [
                'EQ: High-pass at 200Hz',
                'Reverb: Infinite decay (shimmer)',
                'Delay: Ping-pong, long tail',
                'Compression: Heavy (10:1)',
            ],
            automationSuggestions: [
                'Reverse automation for risers',
                'Pitch bend for dramatic effect',
            ],
        },
    ],
    mixingNotes: [
        'Keep vocals sparse and impactful',
        'Heavy sidechain to kick for rhythm',
        'Wide stereo for atmosphere',
    ],
};

// 🎛️ RETURN TRACKS (FX)
export const returnTracks = [
    {
        id: 'reverb',
        name: 'A-Reverb',
        description: 'General reverb send for all elements',
        settings: {
            type: 'Hall',
            decayTime: '2.5s',
            predelay: '20ms',
            damping: '6kHz',
            wetDry: '30%',
        },
    },
    {
        id: 'room',
        name: 'B-Room',
        description: 'Short room ambience for drums',
        settings: {
            type: 'Small Room',
            decayTime: '0.8s',
            predelay: '5ms',
            damping: '8kHz',
            wetDry: '15%',
        },
    },
    {
        id: 'delay',
        name: 'C-Delay',
        description: 'Tempo-synced delay for melodics',
        settings: {
            time: '1/4 note dotted',
            feedback: '40%',
            filterType: 'High-pass at 500Hz',
            wetDry: '25%',
        },
    },
];

// 🎨 GENRE TEMPLATES
export const genreTemplates = {
    'organic-house': {
        id: 'organic-house',
        name: 'Organic House',
        bpm: 122,
        description: 'Deep, organic, Afro-influenced house music',
        requiredGroups: [drumsGroup, melodicsGroup, vocalsGroup],
        arrangementStructure: [
            { section: 'Intro', duration: 16, bars: 16, elements: ['Top Loop', 'Conga Loop', 'Bass'] },
            { section: 'Build-up 1', duration: 16, bars: 16, elements: ['+Kick', '+Perc Loop', 'Filter Sweep'] },
            { section: 'Drop 1', duration: 32, bars: 32, elements: ['Full Drums', 'Main Melody', 'Arp'] },
            { section: 'Breakdown', duration: 16, bars: 16, elements: ['Harmony Layer', 'Vocal One Shot', '-Drums'] },
            { section: 'Build-up 2', duration: 8, bars: 8, elements: ['+White Noise Riser', 'Filter Automation'] },
            { section: 'Drop 2', duration: 32, bars: 32, elements: ['Full Arrangement', 'Fills'] },
            { section: 'Outro', duration: 16, bars: 16, elements: ['-Melody', '-Kick', 'Ambient Fade'] },
        ],
        mixingPhilosophy: [
            'Deep, warm low-end (40-150Hz)',
            'Organic percussion with dynamic movement',
            'Lush, reverb-soaked melodics',
            'Sparse vocals for impact',
            'Heavy sidechain for groove',
        ],
    },
    'melodic-techno': {
        id: 'melodic-techno',
        name: 'Melodic Techno',
        bpm: 124,
        description: 'Emotional, progressive techno with arpeggiated synths',
        requiredGroups: [drumsGroup, melodicsGroup],
        arrangementStructure: [
            { section: 'Intro', duration: 16, bars: 16, elements: ['Kick', 'Arp', 'Bass'] },
            { section: 'Build-up 1', duration: 16, bars: 16, elements: ['+Top Loop', '+Perc Loop'] },
            { section: 'Drop 1', duration: 32, bars: 32, elements: ['Main Melody', 'Harmony Layer'] },
            { section: 'Breakdown', duration: 16, bars: 16, elements: ['-Kick', 'Pad Swell'] },
            { section: 'Build-up 2', duration: 8, bars: 8, elements: ['White Noise Riser'] },
            { section: 'Drop 2', duration: 32, bars: 32, elements: ['Full Arrangement'] },
            { section: 'Outro', duration: 16, bars: 16, elements: ['-Melody', 'Kick + Bass Only'] },
        ],
        mixingPhilosophy: [
            'Tight, punchy kick (40-60Hz + 2-4kHz)',
            'Rolling bassline with movement',
            'Evolving arps and melodic layers',
            'Emotional filter sweeps',
            'Minimal but impactful percussion',
        ],
    },
};

// 📋 EXPORT ALL
export const instrumentDatabase = {
    groups: [drumsGroup, melodicsGroup, vocalsGroup],
    returnTracks,
    genreTemplates,
};

export type GenreTemplateId = keyof typeof genreTemplates;
