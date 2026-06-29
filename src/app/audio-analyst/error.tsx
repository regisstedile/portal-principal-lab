'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { AlertTriangle } from 'lucide-react';

export default function Error({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        console.error(error);
    }, [error]);

    return (
        <div className="min-h-screen bg-black text-white flex items-center justify-center p-4">
            <div className="max-w-md w-full text-center space-y-6">
                <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mx-auto">
                    <AlertTriangle className="w-8 h-8 text-red-500" />
                </div>

                <div className="space-y-2">
                    <h2 className="text-2xl font-bold">Something went wrong!</h2>
                    <p className="text-gray-400">
                        {error.message || "We couldn't analyze your audio file. Please try again."}
                    </p>
                </div>

                <div className="flex gap-4 justify-center">
                    <Button
                        onClick={() => window.location.href = '/audio-analyst'}
                        variant="outline"
                        className="border-gray-700 hover:bg-gray-800"
                    >
                        Go Back
                    </Button>
                    <Button
                        onClick={() => reset()}
                        className="bg-lime-400 text-black hover:bg-lime-500"
                    >
                        Try Again
                    </Button>
                </div>
            </div>
        </div>
    );
}
