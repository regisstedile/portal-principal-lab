'use client';

import { useState, useCallback } from 'react';
import { GeneratorState, TOTAL_STEPS } from '@/lib/generator-data';

export function useGeneratorState() {
    const [state, setState] = useState<GeneratorState>({
        currentStep: 0,
        selections: {},
    });

    const setSelection = useCallback((key: string, value: string) => {
        setState((prev) => ({
            ...prev,
            selections: {
                ...prev.selections,
                [key]: value,
            },
        }));
    }, []);

    const nextStep = useCallback(() => {
        setState((prev) => ({
            ...prev,
            currentStep: prev.currentStep + 1,
        }));
    }, []);

    const previousStep = useCallback(() => {
        setState((prev) => ({
            ...prev,
            currentStep: Math.max(0, prev.currentStep - 1),
        }));
    }, []);

    const goToStep = useCallback((step: number) => {
        setState((prev) => ({
            ...prev,
            currentStep: step,
        }));
    }, []);

    const reset = useCallback(() => {
        setState({
            currentStep: 0,
            selections: {},
        });
    }, []);

    const getProgress = useCallback(() => {
        return Math.round(((state.currentStep + 1) / TOTAL_STEPS) * 100);
    }, [state.currentStep]);

    const hasSelection = useCallback(
        (stepKey: string) => {
            return !!state.selections[stepKey as keyof typeof state.selections];
        },
        [state.selections]
    );

    const getSelectedTags = useCallback(() => {
        return Object.entries(state.selections)
            .filter(([, value]) => value !== undefined)
            .map(([key, value]) => ({ key, value }));
    }, [state.selections]);

    return {
        state,
        setSelection,
        nextStep,
        previousStep,
        goToStep,
        reset,
        getProgress,
        hasSelection,
        getSelectedTags,
    };
}
