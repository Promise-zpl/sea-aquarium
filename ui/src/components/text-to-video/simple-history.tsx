'use client'

import { useState } from 'react'
import type { TextToVideoGeneration } from '@/types/text-to-video'
import { useTranslation } from '@/hooks/useI18n'

interface SimpleHistoryProps {
  generations: TextToVideoGeneration[]
  onSidebarToggle: () => void
}

export function SimpleHistory({ generations, onSidebarToggle }: SimpleHistoryProps) {
  const { t } = useTranslation()
  const [isExpanded, setIsExpanded] = useState(true)

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString(t('textToVideo.display.locale') === 'zh' ? 'zh-CN' : 'en-US')
  }

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString(t('textToVideo.display.locale') === 'zh' ? 'zh-CN' : 'en-US')
  }

  const completedGenerations = generations
    .filter(gen => (gen.status === 'completed' || gen.status === 'success') && gen.resultVideo)
    .slice(0, 10) // Show only last 10 items

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-foreground">{t('textToVideo.history.title')}</h3>
        <button
          onClick={onSidebarToggle}
          className="text-muted-foreground hover:text-foreground p-1"
        >
          ☰
        </button>
      </div>

      {isExpanded && (
        <div className="space-y-2">
          {completedGenerations.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              {t('textToVideo.history.noHistory')}
            </p>
          ) : (
            completedGenerations.map((generation) => (
              <div
                key={generation.id}
                className="border border-border rounded-lg p-3 hover:bg-accent/50 transition-colors cursor-pointer"
              >
                {generation.resultVideo && (
                  <div className="aspect-video bg-muted/30 rounded-md mb-2 relative overflow-hidden">
                    <video
                      className="w-full h-full object-cover rounded-lg"
                      controls
                      poster="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100%25' height='100%25'%3E%3Crect width='100%25' height='100%25' fill='%23f3f4f6'/%3E%3Ctext x='50%25' y='50%25' font-family='Arial' font-size='14' fill='%236b7280' text-anchor='middle' dominant-baseline='middle'%3EVideo%3C/text%3E%3C/svg%3E"
                    >
                      <source src={generation.resultVideo} type="video/mp4" />
                      {t('textToVideo.display.noSupport')}
                    </video>
                  </div>
                )}
                <p className="text-sm text-foreground line-clamp-2 mb-1">
                  {generation.prompt}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatDate(generation.timestamp)} {formatTime(generation.timestamp)}
                </p>
                {generation.negativePrompt && (
                  <p className="text-xs text-muted-foreground line-clamp-1">
                    {t('textToVideo.display.negativePrompt')}: {generation.negativePrompt}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}
