'use client';

import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';

interface InstrumentalToggleProps {
  isInstrumental: boolean;
  onToggle: (isInstrumental: boolean) => void;
  className?: string;
}

export function InstrumentalToggle({ isInstrumental, onToggle, className }: InstrumentalToggleProps) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <Switch
        id="instrumental-toggle"
        checked={isInstrumental}
        onCheckedChange={onToggle}
      />
      <Label htmlFor="instrumental-toggle" className="text-gray-300">
        Modo Instrumental
      </Label>
    </div>
  );
}