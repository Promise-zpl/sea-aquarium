'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import { PageHeader } from '@/components/ui/page-header'
import { ApiSettings } from '@/components/image-to-video/api-settings'
import { ImageUpload } from '@/components/image-to-video/image-upload'
import { PromptInput } from '@/components/image-to-video/prompt-input'
import { WorkflowSelector } from '@/components/image-to-video/workflow-selector'
import { GenerateButton } from '@/components/image-to-video/generate-button'
import { VideoDisplay } from '@/components/image-to-video/video-display'
import { SimpleHistory } from '@/components/image-to-video/simple-history'
import { useImageToVideo } from '@/hooks/useImageToVideo'
import { useTranslation } from '@/hooks/useI18n'
import { useSearchParams } from 'next/navigation'

export default function ImageToVideoPage() {
  const { t } = useTranslation()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const [historyOverlayVisible, setHistoryOverlayVisible] = useState(true)
  const [historyLoadProgress, setHistoryLoadProgress] = useState({ loaded: 0, total: 0 })
  const overlayStartRef = useRef<number>(Date.now())
  const searchParams = useSearchParams()
  const hasAppliedQueryRef = useRef(false)

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
      if (window.innerWidth < 768) {
        setSidebarOpen(false)
      }
    }

    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  const imageToVideoState = useImageToVideo()

  const {
    config,
    generations,
    isLoading,
    isInitializing,
    isHistoryReady,
    error,
    saveConfig,
    generateVideo,
    clearError,
    prompt,
    setPrompt,
    negativePrompt,
    setNegativePrompt,
    startFrame,
    endFrame,
    isLoadingStartFrame,
    isLoadingEndFrame,
    handleStartFrameUpload,
    handleEndFrameUpload,
    clearStartFrame,
    clearEndFrame
  } = imageToVideoState

  useEffect(() => {
    if (hasAppliedQueryRef.current) return
    if (!searchParams) return

    const promptParam = searchParams.get('prompt')
    const negativeParam = searchParams.get('negative_prompt')
    const workflowParam = searchParams.get('workflow')

    if (promptParam) setPrompt(promptParam)
    if (negativeParam) setNegativePrompt(negativeParam)
    if (workflowParam) imageToVideoState.setWorkflow(workflowParam)

    hasAppliedQueryRef.current = true
  }, [searchParams, imageToVideoState, setPrompt, setNegativePrompt])

  const historySkeletonCount = useMemo(() => 1, [])

  useEffect(() => {
    if (isInitializing || !isHistoryReady) {
      overlayStartRef.current = Date.now()
      setHistoryOverlayVisible(true)
      return
    }

    const hasVideos = historyLoadProgress.total > 0
    const shouldHideOverlay = !hasVideos || historyLoadProgress.loaded > 0

    if (!shouldHideOverlay) return

    const elapsed = Date.now() - overlayStartRef.current
    const remaining = Math.max(0, 500 - elapsed)
    const timeout = window.setTimeout(() => {
      setHistoryOverlayVisible(false)
    }, remaining)

    return () => window.clearTimeout(timeout)
  }, [isInitializing, isHistoryReady, historyLoadProgress.loaded, historyLoadProgress.total])

  return (
    <div className="min-h-screen bg-background">

      <div className="flex relative">
        {isMobile && sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/50 z-40 md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <div className={`${sidebarOpen ? 'w-64' : 'w-0'} ${isMobile ? 'fixed inset-y-0 left-0 z-50 md:relative' : 'relative'} transition-all duration-300 overflow-hidden border-r border-border bg-card`}>
          <div className="p-4 h-full overflow-y-auto">
            <SimpleHistory
              generations={generations}
              onSidebarToggle={() => setSidebarOpen(!sidebarOpen)}
            />
          </div>
        </div>

        <div className="flex-1 flex flex-col min-w-0">
          <PageHeader
            title={t('imageToVideo.page.title')}
            description={t('imageToVideo.page.description')}
          >
            {isMobile && (
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="md:hidden p-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
            )}
          </PageHeader>

          <div className="flex-1 overflow-y-auto">
            <div className="max-w-6xl mx-auto p-4 space-y-6">
              <ApiSettings
                config={config}
                onSave={saveConfig}
              />

              {error && (
                <div className="bg-destructive/10 border border-destructive/20 text-destructive p-4 rounded-lg">
                  <div className="flex justify-between items-center">
                    <span>{error}</span>
                    <button
                      onClick={clearError}
                      className="text-destructive hover:text-destructive/80"
                      title={t('common.close')}
                    >
                      ✕
                    </button>
                  </div>
                </div>
              )}

              <div className="grid lg:grid-cols-2 gap-6">
                <div className="space-y-6">
                  <ImageUpload
                    startFrame={startFrame}
                    endFrame={endFrame}
                    onStartFrameUpload={handleStartFrameUpload}
                    onEndFrameUpload={handleEndFrameUpload}
                    onClearStartFrame={clearStartFrame}
                    onClearEndFrame={clearEndFrame}
                    isLoadingStartFrame={isLoadingStartFrame}
                    isLoadingEndFrame={isLoadingEndFrame}
                  />
                </div>

                <div className="space-y-6">
                  <PromptInput
                    prompt={prompt}
                    negativePrompt={negativePrompt}
                    setPrompt={setPrompt}
                    setNegativePrompt={setNegativePrompt}
                    config={config}
                  />
                  <WorkflowSelector state={imageToVideoState} />
                </div>
              </div>

              <GenerateButton
                onGenerate={generateVideo}
                isLoading={isLoading}
                disabled={!config.apiUrl || !config.apiKey}
                startFrame={startFrame}
                endFrame={endFrame}
                prompt={prompt}
              />

              <div className="relative" aria-busy={isInitializing || historyOverlayVisible || !isHistoryReady}>
                {(isInitializing || historyOverlayVisible || !isHistoryReady) && historySkeletonCount > 0 && (
                  <div className="space-y-6">
                    {Array.from({ length: historySkeletonCount }).map((_, index) => (
                      <div
                        key={`image-to-video-skeleton-${index}`}
                        className="rounded-xl border border-border/60 bg-card/40 p-4 shadow-sm"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 space-y-2">
                            <div className="h-4 w-2/3 rounded-full bg-muted/40 animate-pulse" />
                            <div className="h-3 w-1/2 rounded-full bg-muted/30 animate-pulse" />
                            <div className="h-3 w-1/3 rounded-full bg-muted/20" />
                          </div>
                          <div className="h-6 w-16 rounded-full bg-muted/30 animate-pulse" />
                        </div>
                        <div className="mt-4">
                          <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-gradient-to-br from-muted/60 via-muted/30 to-muted/50">
                            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.14),rgba(255,255,255,0.02),rgba(255,255,255,0))] animate-pulse" />
                          </div>
                        </div>
                        <div className="mt-4 flex items-center justify-between">
                          <div className="h-8 w-8 rounded-full bg-muted/40 animate-pulse" />
                          <div className="h-3 w-10 rounded-full bg-muted/30 animate-pulse" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {!isInitializing && isHistoryReady && !historyOverlayVisible && (
                  <div
                    className={`transition-opacity duration-700 ${
                      historyOverlayVisible ? 'opacity-0' : 'opacity-100'
                    }`}
                  >
                    <VideoDisplay
                      generations={generations}
                      isLoading={isLoading}
                      onVideoLoadProgress={(loaded, total) => {
                        setHistoryLoadProgress((prev) => {
                          if (prev.loaded === loaded && prev.total === total) return prev
                          return { loaded, total }
                        })
                      }}
                    />
                  </div>
                )}

                {(isInitializing || historyOverlayVisible) && (
                  <div className="absolute inset-0 flex items-center justify-center bg-background/60 backdrop-blur-sm">
                    <div className="flex flex-col items-center gap-3">
                      <div className="h-10 w-10 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
                      <div className="text-sm text-muted-foreground">loading...</div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
