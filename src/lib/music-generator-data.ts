export interface StepOption {
    id: string;
    label: string;
    subtitle: string;
    icon: string; // emoji
    tag: string; // short tag for summary
    tagColor: string; // color for the tag badge
}

export interface Step {
    id: number;
    key: string;
    title: string;
    question: string;
    icon: string;
    options: StepOption[];
}

export interface MusicGeneratorState {
    currentStep: number;
    selections: {
        genre?: string;
        vibe?: string;
        bpm?: string;
        duration?: string;
        lyrics?: string; // Free text for lyrics or theme
    };
}

// Step 1: Sub-Gênero Eletrônico
export const step1Genre: Step = {
    id: 1,
    key: 'genre',
    title: 'Estilo Eletrônico',
    question: 'Qual a vertente da música?',
    icon: '🎛️',
    options: [
        {
            id: 'minimal-techno',
            label: 'Minimal Techno',
            subtitle: 'Hipnótico, Repetitivo, Clean',
            icon: '⚫',
            tag: 'Minimal',
            tagColor: 'bg-zinc-500',
        },
        {
            id: 'melodic-techno',
            label: 'Melodic Techno',
            subtitle: 'Emocional, Progressivo, Arps',
            icon: '🎹',
            tag: 'Melodic',
            tagColor: 'bg-purple-500',
        },
        {
            id: 'hard-techno',
            label: 'Hard Techno',
            subtitle: 'Rápido, Distorcido, Industrial',
            icon: '🔨',
            tag: 'Hard',
            tagColor: 'bg-red-600',
        },
        {
            id: 'deep-house',
            label: 'Deep House',
            subtitle: 'Groovy, Soulful, Pads',
            icon: '🌊',
            tag: 'Deep',
            tagColor: 'bg-blue-500',
        },
        {
            id: 'tech-house',
            label: 'Tech House',
            subtitle: 'Dançante, Percussivo, Funky',
            icon: '🥁',
            tag: 'Tech',
            tagColor: 'bg-green-500',
        },
        {
            id: 'psytrance',
            label: 'Psytrance',
            subtitle: 'Psicodélico, Galopante, Ácido',
            icon: '🍄',
            tag: 'Psy',
            tagColor: 'bg-pink-500',
        },
        {
            id: 'dnb',
            label: 'Drum & Bass',
            subtitle: 'Quebrado, Bassline, Rápido',
            icon: '🔊',
            tag: 'DnB',
            tagColor: 'bg-yellow-500',
        },
        {
            id: 'ambient',
            label: 'Ambient / Drone',
            subtitle: 'Sem beat, Textura, Atmosfera',
            icon: '🌌',
            tag: 'Ambient',
            tagColor: 'bg-cyan-500',
        },
        {
            id: 'organic-house',
            label: 'Organic House',
            subtitle: 'Natural, Percussivo, Melódico',
            icon: '🌿',
            tag: 'Organic',
            tagColor: 'bg-emerald-500',
        },
    ],
};

// Step 2: Vibe / Atmosfera
export const step2Vibe: Step = {
    id: 2,
    key: 'vibe',
    title: 'Atmosfera',
    question: 'Qual a sensação da faixa?',
    icon: '✨',
    options: [
        {
            id: 'dark-industrial',
            label: 'Dark & Industrial',
            subtitle: 'Sombrio, Galpão, Máquinas',
            icon: '🏭',
            tag: 'Industrial',
            tagColor: 'bg-gray-700',
        },
        {
            id: 'euphoric',
            label: 'Eufórica & Melódica',
            subtitle: 'Mãos pro alto, Festival',
            icon: '🙌',
            tag: 'Eufórica',
            tagColor: 'bg-yellow-400',
        },
        {
            id: 'hypnotic',
            label: 'Hipnótica & Mental',
            subtitle: 'Trance, Repetição, Viagem',
            icon: '🌀',
            tag: 'Hipnótica',
            tagColor: 'bg-indigo-500',
        },
        {
            id: 'aggressive',
            label: 'Agressiva & Tensa',
            subtitle: 'Alta energia, Perigo',
            icon: '⚡',
            tag: 'Agressiva',
            tagColor: 'bg-red-500',
        },
        {
            id: 'spacey',
            label: 'Espacial & Sci-Fi',
            subtitle: 'Futurista, Aliens, Synths',
            icon: '🚀',
            tag: 'Sci-Fi',
            tagColor: 'bg-violet-500',
        },
        {
            id: 'organic',
            label: 'Orgânica & Natural',
            subtitle: 'Elementos reais, Floresta',
            icon: '🌿',
            tag: 'Orgânica',
            tagColor: 'bg-green-600',
        },
    ],
};

// Step 3: BPM Range (Estimativa)
export const step3Bpm: Step = {
    id: 3,
    key: 'bpm',
    title: 'Intensidade (BPM)',
    question: 'Qual o ritmo aproximado?',
    icon: '⏱️',
    options: [
        {
            id: 'low',
            label: 'Baixo (90-110 BPM)',
            subtitle: 'Downtempo, Slow House',
            icon: '🐢',
            tag: 'Slow',
            tagColor: 'bg-blue-300',
        },
        {
            id: 'mid',
            label: 'Médio (120-128 BPM)',
            subtitle: 'House, Techno Padrão',
            icon: '🚶',
            tag: 'Mid',
            tagColor: 'bg-green-400',
        },
        {
            id: 'high',
            label: 'Alto (130-145 BPM)',
            subtitle: 'Peak Time, Hard Techno',
            icon: '🏃',
            tag: 'High',
            tagColor: 'bg-orange-500',
        },
        {
            id: 'very-high',
            label: 'Muito Alto (150+ BPM)',
            subtitle: 'DnB, Hardcore, Psy',
            icon: '🐆',
            tag: 'Fast',
            tagColor: 'bg-red-600',
        },
    ],
};

// Step 4: Duração
export const step4Duration: Step = {
    id: 4,
    key: 'duration',
    title: 'Duração',
    question: 'Qual o tempo da faixa?',
    icon: '⏳',
    options: [
        {
            id: '30',
            label: '30 Segundos',
            subtitle: 'Ideia Rápida / Loop',
            icon: '⚡',
            tag: '30s',
            tagColor: 'bg-gray-500',
        },
        {
            id: '60',
            label: '1 Minuto',
            subtitle: 'Demo Curta',
            icon: '🕐',
            tag: '1min',
            tagColor: 'bg-gray-500',
        },
        {
            id: '120',
            label: '2 Minutos',
            subtitle: 'Arranjo Médio',
            icon: '🕑',
            tag: '2min',
            tagColor: 'bg-gray-500',
        },
        {
            id: '180',
            label: '3 Minutos',
            subtitle: 'Faixa Completa',
            icon: '🕒',
            tag: '3min',
            tagColor: 'bg-gray-500',
        },
        {
            id: '300',
            label: '5 Minutos',
            subtitle: 'Extended Mix',
            icon: '🕔',
            tag: '5min',
            tagColor: 'bg-gray-500',
        },
    ],
};

// Step 5: Lyrics/Theme (Free text)
export const step5Lyrics: Step = {
    id: 5,
    key: 'lyrics',
    title: 'Letras / Tema',
    question: 'Qual o conceito ou letras da música?',
    icon: '🎤',
    options: [], // Free text field, no predefined options
};

export const musicSteps: Step[] = [
    step1Genre,
    step2Vibe,
    step3Bpm,
    step4Duration,
    step5Lyrics,
];

export const TOTAL_MUSIC_STEPS = musicSteps.length;
