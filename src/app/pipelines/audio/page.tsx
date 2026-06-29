'use client';

import { useState } from 'react';
import { PipelineStatus, PipelineStep } from '@/components/pipelines/pipeline-status';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Upload, Music, Mic, Play } from 'lucide-react';
import { toast } from 'sonner';

const INITIAL_STEPS: PipelineStep[] = [
    { id: 'upload', label: 'Upload & Transcribe', status: 'pending', details: 'Upload audio file for transcription' },
    { id: 'analyze', label: 'Audio Analysis', status: 'pending', details: 'Analyze structure, BPM, and key' },
    { id: 'generate', label: 'Music Generation', status: 'pending', details: 'Generate backing track based on analysis' },
    { id: 'ableton', label: 'Ableton Import', status: 'pending', details: 'Send to Ableton Live' },
];

export default function AudioPipelinePage() {
    const [steps, setSteps] = useState<PipelineStep[]>(INITIAL_STEPS);
    const [isProcessing, setIsProcessing] = useState(false);
    const [currentStepId, setCurrentStepId] = useState<string>('upload');

    const updateStepStatus = (id: string, status: PipelineStep['status'], details?: string) => {
        setSteps(prev => prev.map(step =>
            step.id === id ? { ...step, status, details: details || step.details } : step
        ));
    };

    const startPipeline = async () => {
        setIsProcessing(true);

        try {
            // Step 1: Upload & Transcribe
            setCurrentStepId('upload');
            updateStepStatus('upload', 'processing');

            // Simulate API call
            await new Promise(resolve => setTimeout(resolve, 2000));
            updateStepStatus('upload', 'completed', 'Transcription complete');

            // Step 2: Analysis
            setCurrentStepId('analyze');
            updateStepStatus('analyze', 'processing');
            await new Promise(resolve => setTimeout(resolve, 2000));
            updateStepStatus('analyze', 'completed', 'Analysis: 128 BPM, Key Am');

            // Step 3: Generation
            setCurrentStepId('generate');
            updateStepStatus('generate', 'processing');
            await new Promise(resolve => setTimeout(resolve, 3000));
            updateStepStatus('generate', 'completed', 'Music generated successfully');

            // Step 4: Ableton
            setCurrentStepId('ableton');
            updateStepStatus('ableton', 'processing');

            // Call actual API for Ableton (mock for now)
            await fetch('/api/pipeline/audio', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'ableton_control',
                    data: { bpm: 128, trackIndex: 1, clipIndex: 1 }
                })
            });

            updateStepStatus('ableton', 'completed', 'Sent to Ableton Live');

            toast.success('Pipeline completed successfully!');

        } catch (error) {
            console.error(error);
            if (currentStepId) {
                updateStepStatus(currentStepId, 'failed', 'Step failed');
            }
            toast.error('Pipeline failed');
        } finally {
            setIsProcessing(false);
            setCurrentStepId('');
        }
    };

    return (
        <div className="min-h-screen bg-black text-white p-8">
            <div className="max-w-4xl mx-auto space-y-8">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold flex items-center gap-3">
                            <Music className="w-8 h-8 text-lime-400" />
                            Audio Pipeline
                        </h1>
                        <p className="text-gray-400 mt-2">
                            Automated workflow: Transcription → Analysis → Generation → Ableton
                        </p>
                    </div>
                    <Button
                        onClick={startPipeline}
                        disabled={isProcessing}
                        className="bg-lime-400 text-black hover:bg-lime-500 font-bold px-8 py-6 text-lg"
                    >
                        {isProcessing ? 'Processing...' : 'Start Pipeline'}
                        {!isProcessing && <Play className="w-5 h-5 ml-2" />}
                    </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Input Section */}
                    <Card className="bg-gray-900 border-gray-800">
                        <CardHeader>
                            <CardTitle className="text-white flex items-center gap-2">
                                <Upload className="w-5 h-5" />
                                Input Source
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="border-2 border-dashed border-gray-700 rounded-xl p-8 text-center hover:border-lime-400/50 transition-colors cursor-pointer">
                                <Mic className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                                <p className="text-gray-300 font-medium">Drop audio file here</p>
                                <p className="text-sm text-gray-500 mt-2">WAV, MP3, M4A (Max 100MB)</p>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Status Section */}
                    <PipelineStatus steps={steps} currentStepId={currentStepId} />
                </div>
            </div>
        </div>
    );
}
