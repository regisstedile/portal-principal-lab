'use client';

import { CheckCircle2, Circle, Loader2, XCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export type PipelineStepStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface PipelineStep {
    id: string;
    label: string;
    status: PipelineStepStatus;
    details?: string;
}

interface PipelineStatusProps {
    steps: PipelineStep[];
    currentStepId?: string;
}

export function PipelineStatus({ steps, currentStepId }: PipelineStatusProps) {
    return (
        <Card className="bg-gray-900 border-gray-800">
            <CardHeader>
                <CardTitle className="text-white">Pipeline Progress</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="space-y-6">
                    {steps.map((step, index) => {
                        const isCurrent = step.id === currentStepId;
                        const isLast = index === steps.length - 1;

                        return (
                            <div key={step.id} className="relative flex gap-4">
                                {/* Connector Line */}
                                {!isLast && (
                                    <div
                                        className={`absolute left-[15px] top-8 bottom-[-24px] w-0.5 
                      ${step.status === 'completed' ? 'bg-lime-500/50' : 'bg-gray-800'}`}
                                    />
                                )}

                                {/* Icon */}
                                <div className="relative z-10">
                                    {step.status === 'completed' && (
                                        <CheckCircle2 className="w-8 h-8 text-lime-400 bg-gray-900" />
                                    )}
                                    {step.status === 'processing' && (
                                        <Loader2 className="w-8 h-8 text-blue-400 animate-spin bg-gray-900" />
                                    )}
                                    {step.status === 'failed' && (
                                        <XCircle className="w-8 h-8 text-red-500 bg-gray-900" />
                                    )}
                                    {step.status === 'pending' && (
                                        <Circle className={`w-8 h-8 bg-gray-900 ${isCurrent ? 'text-blue-400' : 'text-gray-700'}`} />
                                    )}
                                </div>

                                {/* Content */}
                                <div className="pt-1">
                                    <h3 className={`font-medium ${step.status === 'completed' ? 'text-lime-400' :
                                            step.status === 'processing' ? 'text-blue-400' :
                                                step.status === 'failed' ? 'text-red-400' : 'text-gray-400'
                                        }`}>
                                        {step.label}
                                    </h3>
                                    {step.details && (
                                        <p className="text-sm text-gray-500 mt-1">{step.details}</p>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </CardContent>
        </Card>
    );
}
