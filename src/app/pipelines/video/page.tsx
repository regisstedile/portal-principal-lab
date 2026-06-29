'use client';

import { useState } from 'react';
import { PipelineStatus, PipelineStep } from '@/components/pipelines/pipeline-status';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Video, FileText, User, Play, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

const INITIAL_STEPS: PipelineStep[] = [
    { id: 'script', label: 'Script Generation', status: 'pending', details: 'Generate video script from topic' },
    { id: 'character', label: 'Character Generation', status: 'pending', details: 'Create VEO-3 character' },
    { id: 'audio', label: 'Audio Production', status: 'pending', details: 'Generate voiceover and music' },
    { id: 'render', label: 'Video Rendering', status: 'pending', details: 'Assemble and render final video' },
];

export default function VideoPipelinePage() {
    const [steps, setSteps] = useState<PipelineStep[]>(INITIAL_STEPS);
    const [isProcessing, setIsProcessing] = useState(false);
    const [currentStepId, setCurrentStepId] = useState<string>('script');
    const [topic, setTopic] = useState('');

    const updateStepStatus = (id: string, status: PipelineStep['status'], details?: string) => {
        setSteps(prev => prev.map(step =>
            step.id === id ? { ...step, status, details: details || step.details } : step
        ));
    };

    const startPipeline = async () => {
        if (!topic) {
            toast.error('Please enter a topic');
            return;
        }

        setIsProcessing(true);

        try {
            // Step 1: Script
            setCurrentStepId('script');
            updateStepStatus('script', 'processing');

            // Call API
            await fetch('/api/pipeline/video', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'generate_script', data: { topic } })
            });

            // Mock wait for completion (in real app, use SSE/Polling)
            await new Promise(resolve => setTimeout(resolve, 2000));
            updateStepStatus('script', 'completed', 'Script generated');

            // Step 2: Character
            setCurrentStepId('character');
            updateStepStatus('character', 'processing');
            await fetch('/api/pipeline/video', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'generate_character', data: {} })
            });
            await new Promise(resolve => setTimeout(resolve, 3000));
            updateStepStatus('character', 'completed', 'Character ready');

            // Step 3: Audio (Trigger Audio Pipeline)
            setCurrentStepId('audio');
            updateStepStatus('audio', 'processing');
            // Here we would call the audio pipeline API
            await new Promise(resolve => setTimeout(resolve, 2000));
            updateStepStatus('audio', 'completed', 'Audio track ready');

            // Step 4: Render
            setCurrentStepId('render');
            updateStepStatus('render', 'processing');
            await fetch('/api/pipeline/video', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'render_video',
                    data: { script: 'mock', characterId: 'mock', audioUrl: 'mock' }
                })
            });
            await new Promise(resolve => setTimeout(resolve, 5000));
            updateStepStatus('render', 'completed', 'Video rendered successfully');

            toast.success('Video Pipeline completed!');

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
                            <Video className="w-8 h-8 text-purple-400" />
                            Video Pipeline
                        </h1>
                        <p className="text-gray-400 mt-2">
                            AI Video Production: Script → Character → Audio → Render
                        </p>
                    </div>
                    <Button
                        onClick={startPipeline}
                        disabled={isProcessing}
                        className="bg-purple-500 text-white hover:bg-purple-600 font-bold px-8 py-6 text-lg"
                    >
                        {isProcessing ? 'Generating...' : 'Create Video'}
                        {!isProcessing && <Sparkles className="w-5 h-5 ml-2" />}
                    </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Input Section */}
                    <Card className="bg-gray-900 border-gray-800">
                        <CardHeader>
                            <CardTitle className="text-white flex items-center gap-2">
                                <FileText className="w-5 h-5" />
                                Video Topic
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                <input
                                    type="text"
                                    value={topic}
                                    onChange={(e) => setTopic(e.target.value)}
                                    placeholder="Enter a topic (e.g., 'The Future of AI')"
                                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-purple-500"
                                    disabled={isProcessing}
                                />
                                <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-700">
                                    <div className="flex items-center gap-2 text-sm text-gray-400 mb-2">
                                        <User className="w-4 h-4" />
                                        <span>Character: VEO-3 (Auto-generated)</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-sm text-gray-400">
                                        <Video className="w-4 h-4" />
                                        <span>Format: 1080p Vertical</span>
                                    </div>
                                </div>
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
