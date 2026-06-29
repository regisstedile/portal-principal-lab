'use client';

import { useState, KeyboardEvent } from 'react';
import { X } from 'lucide-react';
import { Input } from './input';
import { Badge } from './badge';

interface TagInputProps {
  tags: string[];
  onChange: (tags: string[]) => void;
  placeholder?: string;
  variant?: 'positive' | 'negative';
  maxTags?: number;
}

export function TagInput({
  tags,
  onChange,
  placeholder = 'Digite e pressione Enter...',
  variant = 'positive',
  maxTags
}: TagInputProps) {
  const [inputValue, setInputValue] = useState('');

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && inputValue.trim()) {
      e.preventDefault();

      if (maxTags && tags.length >= maxTags) {
        return;
      }

      const newTag = inputValue.trim();
      if (!tags.includes(newTag)) {
        onChange([...tags, newTag]);
      }
      setInputValue('');
    } else if (e.key === 'Backspace' && !inputValue && tags.length > 0) {
      onChange(tags.slice(0, -1));
    }
  };

  const removeTag = (indexToRemove: number) => {
    onChange(tags.filter((_, index) => index !== indexToRemove));
  };

  const variantStyles = {
    positive: {
      badge: 'bg-lime-400/20 text-lime-400 hover:bg-lime-400/30 border-lime-400/40',
      icon: 'text-lime-300 hover:text-lime-100'
    },
    negative: {
      badge: 'bg-red-400/20 text-red-400 hover:bg-red-400/30 border-red-400/40',
      icon: 'text-red-300 hover:text-red-100'
    }
  };

  const styles = variantStyles[variant];

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2 min-h-[40px] p-2 bg-gray-900 rounded-lg border border-gray-800">
        {tags.map((tag, index) => (
          <Badge
            key={index}
            variant="outline"
            className={`${styles.badge} flex items-center gap-1 px-2 py-1`}
          >
            <span className="text-xs">{tag}</span>
            <button
              type="button"
              onClick={() => removeTag(index)}
              className={`ml-1 ${styles.icon} transition-colors`}
            >
              <X className="w-3 h-3" />
            </button>
          </Badge>
        ))}
        {(!maxTags || tags.length < maxTags) && (
          <Input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={tags.length === 0 ? placeholder : ''}
            className="flex-1 min-w-[200px] border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 text-sm h-7"
          />
        )}
      </div>
      <p className="text-xs text-gray-500">
        Pressione Enter para adicionar{maxTags ? ` (${tags.length}/${maxTags})` : ''}
      </p>
    </div>
  );
}
