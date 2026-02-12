'use client'

import React, { useEffect, useRef, useState } from 'react'
import type { ImageToVideoGeneration } from '@/types/image-to-video'
import { useTranslation } from '@/hooks/useI18n'

interface VideoDisplayProps {
  generations: ImageToVideoGeneration[]
  isLoading: boolean
  onCancel?: (generationId: string, jobId?: string) => void
  onDelete?: (generationId: string) => void
  onVideoLoadProgress?: (loaded: number, total: number) => void
}

export function VideoDisplay({
  generations,
  isLoading,
  onCancel,
  onDelete,
  onVideoLoadProgress
}: VideoDisplayProps) {
  const { t } = useTranslation()
  const [selectedVideo, setSelectedVideo] = useState<string | null>(null)
  const [loadedVideos, setLoadedVideos] = useState<Record<string, boolean>>({})
  const [localThumbnails, setLocalThumbnails] = useState<Record<string, string>>({})
  const lastLoadProgressRef = useRef({ loaded: -1, total: -1 })
  const thumbnailUploadRef = useRef<Record<string, boolean>>({})

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleString(t('imageToVideo.display.locale') === 'zh' ? 'zh-CN' : 'en-US')
  }

  const formatProgressValue = (generation: ImageToVideoGeneration) => {
    if (typeof generation.progress === 'number' && !Number.isNaN(generation.progress)) {
      return Math.min(100, Math.max(0, generation.progress))
    }
    if (typeof generation.currentStep === 'number' && typeof generation.totalSteps === 'number' && generation.totalSteps > 0) {
      return Math.min(100, Math.max(0, (generation.currentStep / generation.totalSteps) * 100))
    }
    return undefined
  }

  const activeGenerations = generations.filter(gen =>
    gen.status !== 'completed' && 
    gen.status !== 'success' && 
    gen.status !== 'failed' && 
    gen.status !== 'cancelled'
  )

  const completedGenerations = generations.filter(gen =>
    (gen.status === 'completed' || gen.status === 'success') && gen.resultVideo
  )

  const failedGenerations = generations.filter(gen => 
    gen.status === 'failed'
  )

  const handleVideoLoad = (key: string) => {
    setLoadedVideos((prev) => (prev[key] ? prev : { ...prev, [key]: true }))
  }

  const handleThumbnailCapture = async (
    generation: ImageToVideoGeneration,
    videoElement: HTMLVideoElement
  ) => {
    if (generation.thumbnailUrl || thumbnailUploadRef.current[generation.id]) return

    thumbnailUploadRef.current[generation.id] = true

    try {
      if (!videoElement.videoWidth || !videoElement.videoHeight) return

      const canvas = document.createElement('canvas')
      canvas.width = videoElement.videoWidth
      canvas.height = videoElement.videoHeight

      const context = canvas.getContext('2d')
      if (!context) return

      context.drawImage(videoElement, 0, 0, canvas.width, canvas.height)
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85)
      const uploadId = generation.dbGenerationId || generation.id

      const response = await fetch('/api/video-thumbnail', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ generationId: uploadId, thumbnailDataUrl: dataUrl })
      })

      if (!response.ok) return

      const result = await response.json()
      if (result?.success && result?.data?.thumbnailUrl) {
        setLocalThumbnails((prev) => ({
          ...prev,
          [generation.id]: result.data.thumbnailUrl
        }))
      }
    } catch (error) {
      console.warn('Failed to capture video thumbnail', error)
    }
  }

  useEffect(() => {
    if (!onVideoLoadProgress) return

    const totalVideos = completedGenerations.length
    const loadedVideosCount = completedGenerations.reduce((sum, generation) => {
      const videoKey = `${generation.id}-result`
      return sum + (loadedVideos[videoKey] ? 1 : 0)
    }, 0)

    if (
      lastLoadProgressRef.current.loaded !== loadedVideosCount ||
      lastLoadProgressRef.current.total !== totalVideos
    ) {
      lastLoadProgressRef.current = { loaded: loadedVideosCount, total: totalVideos }
      onVideoLoadProgress(loadedVideosCount, totalVideos)
    }
  }, [completedGenerations, loadedVideos, onVideoLoadProgress])

  if (completedGenerations.length === 0 && !isLoading && activeGenerations.length === 0 && failedGenerations.length === 0) {
    return (
      <div className="border border-border rounded-lg bg-card p-8 text-center">
        <div className="text-muted-foreground">
          <div className="text-4xl mb-2">🎬</div>
          <p>{t('imageToVideo.display.empty.title')}</p>
          <p className="text-sm">{t('imageToVideo.display.empty.description')}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="border border-border rounded-lg bg-card p-4">
      <h3 className="text-lg font-semibold text-foreground mb-4">{t('imageToVideo.display.title')}</h3>

      {activeGenerations.length > 0 && (
        <div className="mb-6 space-y-3">
          {activeGenerations.map((generation) => {
            const progressValue = formatProgressValue(generation)
            const progressWidth = progressValue !== undefined ? progressValue : 30

            return (
              <div key={generation.id} className="rounded-md border border-border bg-card/60 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-sm font-medium text-foreground">
                    {generation.prompt || t('imageToVideo.title')}
                  </p>
                  <span className="text-xs font-semibold text-primary">
                    {t(`imageToVideo.display.status.${generation.status}` as any) || generation.status}
                  </span>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{t('imageToVideo.display.progressLabel')}</span>
                    <span className="font-medium text-foreground">
                      {progressValue !== undefined ? `${Math.round(progressValue)}%` : t('imageToVideo.display.processing')}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-all duration-500"
                      style={{ width: `${progressWidth}%` }}
                    />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Failed Generations */}
      {failedGenerations.length > 0 && (
        <div className="mb-6 space-y-3">
          <div className="mb-2">
            <p className="text-sm font-medium text-destructive uppercase tracking-wide">
              {t('imageToVideo.display.failedTitle') || 'Failed Generations'}
            </p>
          </div>
          {failedGenerations.map((generation) => (
            <div key={generation.id} className="rounded-md border border-destructive/30 bg-destructive/5 p-4">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm font-medium text-foreground">
                  {generation.prompt || t('imageToVideo.title')}
                </p>
                <span className="text-xs font-semibold text-destructive">
                  {t('imageToVideo.display.status.failed') || 'Failed'}
                </span>
              </div>
              {generation.error && (
                <div className="mt-2 p-3 bg-destructive/10 border border-destructive/20 rounded text-sm text-destructive">
                  <p className="font-medium mb-1">{t('imageToVideo.display.error') || 'Error'}:</p>
                  <p className="text-xs break-words">{generation.error}</p>
                </div>
              )}
              {generation.message && (
                <div className="mt-2 text-xs text-muted-foreground">
                  {t('imageToVideo.display.messageLabel') || 'Message'}: {generation.message}
                </div>
              )}
              <div className="mt-2 text-xs text-muted-foreground">
                {formatDate(generation.timestamp)}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Completed Generations */}
      <div className="space-y-6">
        {completedGenerations.map((generation) => {
          const videoKey = `${generation.id}-result`
          const isVideoLoaded = !!loadedVideos[videoKey]

          return (
          <div key={generation.id} className="border border-border rounded-lg bg-card overflow-hidden">
            <div className="p-4 bg-muted/30 border-b border-border">
              <p className="text-sm text-foreground font-medium mb-1">
                {generation.prompt || t('imageToVideo.title')}
              </p>
              <div className="text-xs text-muted-foreground">
                {formatDate(generation.timestamp)}
              </div>
            </div>
            <div className="p-4">
              {generation.resultVideo ? (
                <div className="space-y-2">
                  <div className="relative aspect-video overflow-hidden rounded-lg border border-border bg-muted/20">
                    <div
                      className={`absolute inset-0 rounded-lg bg-gradient-to-br from-muted/60 via-muted/30 to-muted/50 transition-opacity duration-700 ${
                        isVideoLoaded ? 'opacity-0' : 'opacity-100'
                      }`}
                    />
                    <video
                      src={generation.resultVideo}
                      controls
                      crossOrigin="anonymous"
                      poster={generation.thumbnailUrl || localThumbnails[generation.id]}
                      className="relative z-10 w-full h-full object-contain"
                      onLoadedData={(event) => {
                        handleVideoLoad(videoKey)
                        handleThumbnailCapture(generation, event.currentTarget)
                      }}
                      onError={() => handleVideoLoad(videoKey)}
                    />
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <p>{t('imageToVideo.display.empty.title')}</p>
                </div>
              )}
            </div>
          </div>
          )
        })}
      </div>
    </div>
  )
}
