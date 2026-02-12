'use client'

import { Button } from '@/components/ui/button'

interface ChatModeToggleProps {
  mode: 'single' | 'comparison'
  onModeChange: (mode: 'single' | 'comparison') => void
}

export function ChatModeToggle({ mode, onModeChange }: ChatModeToggleProps) {
  return (
    <div className="flex items-center bg-muted rounded-lg p-1">
      <Button
        variant={mode === 'single' ? 'default' : 'ghost'}
        size="sm"
        onClick={() => onModeChange('single')}
        className="px-3 py-1.5 text-sm"
      >
        Single AI
      </Button>
      <Button
        variant={mode === 'comparison' ? 'default' : 'ghost'}
        size="sm"
        onClick={() => onModeChange('comparison')}
        className="px-3 py-1.5 text-sm"
      >
        Multi-AI Compare
      </Button>
    </div>
  )
}