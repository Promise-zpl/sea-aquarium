'use client'

import { Button } from '@/components/ui/button'
import { Square } from 'lucide-react'
import { useChat } from '@/contexts/chat-context'

interface StopButtonProps {
  sessionId?: string
  onStopAll?: () => void
  className?: string
}

export function StopButton({ sessionId, onStopAll, className = '' }: StopButtonProps) {
  const { stopStreaming, stopAllStreaming, isStreaming } = useChat()

  const handleStop = () => {
    if (sessionId) {
      const success = stopStreaming(sessionId)
      if (success && onStopAll) {
        onStopAll()
      }
    } else {
      stopAllStreaming()
      if (onStopAll) {
        onStopAll()
      }
    }
  }

  // Determine if this specific session is streaming
  const isCurrentlyStreaming = sessionId ? isStreaming(sessionId) : false

  // Show stop button only when streaming
  if (!isCurrentlyStreaming && !sessionId) {
    return null
  }

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleStop}
      className={`text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 ${className}`}
      title={sessionId ? "停止生成" : "停止所有生成"}
    >
      <Square className="h-4 w-4 mr-1" />
      停止生成
    </Button>
  )
}