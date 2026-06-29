// src/lib/types/instrument.ts

export interface Instrument {
    id: string;
    name: string;
    category: 'kick' | 'bass' | 'synth' | 'pad' | 'hihat' | 'perc' | 'fx' | 'melodic' | 'atmosphere' | 'vocal';
    description: string;
    technicalSpecs: string[];
    processingChain: string[];
    automationSuggestions: string[];
    customSpecs: string[];
    volume: number; // 0-100
}

export interface SelectedInstrument extends Instrument {
    enabled: boolean;
    customSpecs: string[];
}
