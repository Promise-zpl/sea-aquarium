'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import { ApiSettings } from '@/components/text-to-video/api-settings'
import { PromptInput } from '@/components/text-to-video/prompt-input'
import { AdvancedSettings } from '@/components/text-to-video/advanced-settings'
import { GenerateButton } from '@/components/text-to-video/generate-button'
import { VideoDisplay } from '@/components/text-to-video/video-display'
import { SimpleHistory } from '@/components/text-to-video/simple-history'
import { useTextToVideo } from '@/hooks/useTextToVideo'
import { textToVideoStorage } from '@/lib/storage/text-to-video-storage'
import { useTranslation } from '@/hooks/useI18n'
import { useSearchParams } from 'next/navigation'

// 暴露 textToVideoStorage 到全局对象，便于控制台调试
if (typeof window !== 'undefined') {
  ;(window as any).textToVideoStorage = textToVideoStorage
}

// 暴露调试函数到全局对象
if (typeof window !== 'undefined') {
  ;(window as any).debugTextToVideo = () => {
    // 这个函数会在组件中通过 ref 暴露
    console.log('使用 useTextToVideo hook 返回的调试函数')
  }
}

export default function TextToVideoPage() {
  const { t } = useTranslation()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const [historyOverlayVisible, setHistoryOverlayVisible] = useState(true)
  const [historyLoadProgress, setHistoryLoadProgress] = useState({ loaded: 0, total: 0 })
  const overlayStartRef = useRef<number>(Date.now())
  const searchParams = useSearchParams()
  const hasAppliedQueryRef = useRef(false)

  // 检测移动设备
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
      if (window.innerWidth < 768) {
        setSidebarOpen(false) // 移动端默认关闭侧边栏
      }
    }

    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  const textToVideoState = useTextToVideo()

  const {
    config,
    generations,
    isLoading,
    isInitializing,
    error,
    saveConfig,
    generateVideo,
    clearError,
    prompt,
    setPrompt,
    negativePrompt,
    setNegativePrompt
  } = textToVideoState

  useEffect(() => {
    if (hasAppliedQueryRef.current) return
    if (!searchParams) return

    const promptParam = searchParams.get('prompt')
    const negativeParam = searchParams.get('negative_prompt')
    const workflowParam = searchParams.get('workflow')
    const widthParam = searchParams.get('width')
    const heightParam = searchParams.get('height')
    const stepsParam = searchParams.get('steps')
    const cfgParam = searchParams.get('cfg_scale')
    const seedParam = searchParams.get('seed')
    const advancedParam = searchParams.get('advanced')

    if (promptParam) setPrompt(promptParam)
    if (negativeParam) setNegativePrompt(negativeParam)

    const parsedWidth = widthParam ? parseInt(widthParam, 10) : null
    const parsedHeight = heightParam ? parseInt(heightParam, 10) : null
    const parsedSteps = stepsParam ? parseInt(stepsParam, 10) : null
    const parsedCfg = cfgParam ? parseFloat(cfgParam) : null
    const parsedSeed = seedParam ? parseInt(seedParam, 10) : null

    const hasAdvanced = Boolean(
      advancedParam === '1' ||
        parsedWidth ||
        parsedHeight ||
        parsedSteps ||
        parsedCfg ||
        parsedSeed
    )

    if (hasAdvanced) {
      textToVideoState.setOverrideWorkflowSettings(true)
      if (workflowParam) textToVideoState.setWorkflow(workflowParam)
      if (parsedWidth !== null && Number.isFinite(parsedWidth)) textToVideoState.setWidth(parsedWidth)
      if (parsedHeight !== null && Number.isFinite(parsedHeight)) textToVideoState.setHeight(parsedHeight)
      if (parsedSteps !== null && Number.isFinite(parsedSteps)) textToVideoState.setSteps(parsedSteps)
      if (parsedCfg !== null && Number.isFinite(parsedCfg)) textToVideoState.setCfgScale(parsedCfg)
      if (parsedSeed !== null && Number.isFinite(parsedSeed)) textToVideoState.setSeed(parsedSeed)
    } else if (workflowParam) {
      textToVideoState.setWorkflow(workflowParam)
    }

    hasAppliedQueryRef.current = true
  }, [searchParams, textToVideoState, setPrompt, setNegativePrompt])

  const historySkeletonCount = useMemo(() => 1, [])

  useEffect(() => {
    if (isInitializing) {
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
  }, [isInitializing, historyLoadProgress.loaded, historyLoadProgress.total])

  // Load config on mount
  useEffect(() => {
    // Config is automatically loaded in useTextToVideo hook
  }, [])

  return (
    <div className="min-h-screen bg-background">

      <div className="flex relative">
        {/* Mobile Sidebar Overlay */}
        {isMobile && sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/50 z-40 md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Sidebar */}
        <div className={`${sidebarOpen ? 'w-64' : 'w-0'} ${isMobile ? 'fixed inset-y-0 left-0 z-50 md:relative' : 'relative'} transition-all duration-300 overflow-hidden border-r border-border bg-card`}>
          <div className="p-4 h-full overflow-y-auto">
            <SimpleHistory
              generations={generations}
              onSidebarToggle={() => setSidebarOpen(!sidebarOpen)}
            />
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Header */}
          <div className="border-b border-border bg-card p-4">
            <div className="max-w-6xl mx-auto">
              <div className="flex justify-between items-center">
                <div>
                  <h1 className="text-2xl font-bold text-foreground mb-2">
                    {t('textToVideo.page.title')}
                  </h1>
                  <p className="text-muted-foreground">
                    {t('textToVideo.page.description')}
                  </p>
                </div>

                {/* Mobile sidebar toggle */}
                {isMobile && (
                  <button
                    onClick={() => setSidebarOpen(!sidebarOpen)}
                    className="md:hidden p-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                    title={t('textToVideo.page.sidebarToggle')}
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto">
            <div className="max-w-6xl mx-auto p-4 space-y-6">
              {/* API Settings */}
              <ApiSettings
                config={config}
                onSave={saveConfig}
              />

              {/* Error Display */}
              {error && (
                <div className="bg-destructive/10 border border-destructive/20 text-destructive p-4 rounded-lg">
                  <div className="flex justify-between items-center">
                    <span>{error}</span>
                    <button
                      onClick={clearError}
                      className="text-destructive hover:text-destructive/80"
                      title={t('common.close')}
                    >
                      {t('textToVideo.error.close')}
                    </button>
                  </div>
                </div>
              )}

              {/* Two Column Layout for Prompt and Advanced Settings */}
              <div className="grid lg:grid-cols-2 gap-6">
                {/* Prompt Input */}
                <div className="space-y-6">
                  <PromptInput
                    prompt={prompt}
                    negativePrompt={negativePrompt}
                    setPrompt={setPrompt}
                    setNegativePrompt={setNegativePrompt}
                    config={config}
                  />
                </div>

                {/* Advanced Settings */}
                <div className="space-y-6">
                  <AdvancedSettings state={textToVideoState} />
                </div>
              </div>

              {/* Generate Button */}
              <GenerateButton
                onGenerate={generateVideo}
                isLoading={isLoading}
                disabled={false}
                prompt={prompt}
              />

              {/* Generated Videos Display */}
              <div className="relative" aria-busy={isInitializing || historyOverlayVisible}>
                {(isInitializing || historyOverlayVisible) && historySkeletonCount > 0 && (
                  <div className="space-y-6">
                    {Array.from({ length: historySkeletonCount }).map((_, index) => (
                      <div
                        key={`text-to-video-skeleton-${index}`}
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

                {!isInitializing && !historyOverlayVisible && (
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
