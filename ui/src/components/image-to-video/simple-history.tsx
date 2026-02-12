'use client'

import type { ImageToVideoGeneration } from '@/types/image-to-video'
import { useTranslation } from '@/hooks/useI18n'

interface SimpleHistoryProps {
  generations: ImageToVideoGeneration[]
  onSidebarToggle: () => void
}

export function SimpleHistory({ generations, onSidebarToggle }: SimpleHistoryProps) {
  const { t } = useTranslation()
  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString(t('imageToVideo.display.locale') === 'zh' ? 'zh-CN' : 'en-US')
  }

  const completedGenerations = generations
    .filter(gen => (gen.status === 'completed' || gen.status === 'success') && gen.resultVideo)
    .slice(0, 10)

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-foreground">{t('imageToVideo.history.title')}</h3>
        <button
          onClick={onSidebarToggle}
          className="text-muted-foreground hover:text-foreground p-1"
        >
          ☰
        </button>
      </div>

      <div className="space-y-2">
        {completedGenerations.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            {t('imageToVideo.history.noHistory')}
          </p>
        ) : (
          completedGenerations.map((generation) => (
            <div
              key={generation.id}
              className="border border-border rounded-lg p-3 hover:bg-accent/50 transition-colors"
            >
              {generation.resultVideo && (
                <div className="aspect-video bg-muted/30 rounded-md mb-2 relative overflow-hidden">
                  <video
                    className="w-full h-full object-cover rounded-lg"
                    controls
                  >
                    <source src={generation.resultVideo} type="video/mp4" />
                  </video>
                </div>
              )}
              <p className="text-sm text-foreground line-clamp-2 mb-1">
                {generation.prompt || t('imageToVideo.title')}
              </p>
              <p className="text-xs text-muted-foreground">
                {formatDate(generation.timestamp)}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
