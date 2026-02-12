'use client'

import { useState } from 'react'
import type { TextToImageGeneration } from '@/types/text-to-image'
import { useTranslation } from '@/hooks/useI18n'

interface SimpleHistoryProps {
  generations: TextToImageGeneration[]
  onSidebarToggle: () => void
}

export function SimpleHistory({ generations, onSidebarToggle }: SimpleHistoryProps) {
  const { t } = useTranslation()
  const [isExpanded, setIsExpanded] = useState(true)

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString(t('textToImage.display.locale') === 'zh' ? 'zh-CN' : 'en-US')
  }

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString(t('textToImage.display.locale') === 'zh' ? 'zh-CN' : 'en-US')
  }

  const completedGenerations = generations
    .filter(gen => gen.status === 'success' && gen.images && gen.images.length > 0)
    .slice(0, 10) // Show only last 10 items

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-foreground">{t('textToImage.history.title')}</h3>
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
              {t('textToImage.history.noHistory')}
            </p>
          ) : (
            completedGenerations.map((generation) => (
              <div
                key={generation.id}
                className="border border-border rounded-lg p-3 hover:bg-accent/50 transition-colors cursor-pointer"
              >
                {generation.images && generation.images.length > 0 && (
                  <img
                    src={generation.images[0]}
                    alt={generation.prompt}
                    className="w-full h-24 object-cover rounded mb-2"
                  />
                )}
                <p className="text-sm text-foreground line-clamp-2 mb-1">
                  {generation.prompt}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatDate(generation.timestamp)} {formatTime(generation.timestamp)}
                </p>
                {generation.negativePrompt && (
                  <p className="text-xs text-muted-foreground line-clamp-1">
                    {t('textToImage.display.negativePrompt')}: {generation.negativePrompt}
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