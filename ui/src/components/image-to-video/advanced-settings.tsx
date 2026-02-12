'use client'

import { useState } from 'react'
import type { UseImageToVideoReturn } from '@/hooks/useImageToVideo'
import {
  SIZE_PRESETS,
  AVAILABLE_SAMPLERS,
  DEFAULT_GENERATION_PARAMS,
  type ImageFormat
} from '@/types/text-to-image'
import { ChevronDown, ChevronUp, RefreshCw } from 'lucide-react'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { useTranslation } from '@/hooks/useI18n'

interface AdvancedSettingsProps {
  state: UseImageToVideoReturn
}

export function AdvancedSettings({ state }: AdvancedSettingsProps) {
  const { t } = useTranslation()
  const {
    workflow,
    setWorkflow,
    width,
    setWidth,
    height,
    setHeight,
    steps,
    setSteps,
    cfgScale,
    setCfgScale,
    seed,
    setSeed,
    samplerName,
    setSamplerName,
    batchSize,
    setBatchSize,
    outputFormat,
    setOutputFormat,
    availableWorkflows,
    isLoadingWorkflows,
    loadWorkflows,
    config,
    overrideWorkflowSettings,
    setOverrideWorkflowSettings
  } = state

  const [showAdvanced, setShowAdvanced] = useState(false)

  const handleRandomSeed = () => {
    setSeed(Math.floor(Math.random() * 1000000))
  }

  const effectiveWidth = width ?? DEFAULT_GENERATION_PARAMS.width ?? 512
  const effectiveHeight = height ?? DEFAULT_GENERATION_PARAMS.height ?? 512
  const effectiveSteps = steps ?? DEFAULT_GENERATION_PARAMS.steps ?? 20
  const effectiveCfgScale = cfgScale ?? DEFAULT_GENERATION_PARAMS.cfgScale ?? 7.5
  const effectiveSeed = seed ?? DEFAULT_GENERATION_PARAMS.seed ?? -1
  const effectiveBatchSize = batchSize ?? DEFAULT_GENERATION_PARAMS.batchSize ?? 1
  const effectiveSampler = samplerName ?? DEFAULT_GENERATION_PARAMS.samplerName ?? AVAILABLE_SAMPLERS[0]
  const effectiveOutputFormat = outputFormat ?? DEFAULT_GENERATION_PARAMS.outputFormat ?? 'png'

  return (
    <div className="border border-border rounded-lg bg-card p-4 space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-foreground">{t('imageToVideo.advanced.title')}</h3>
        <button
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="text-muted-foreground hover:text-foreground transition-colors"
        >
          {showAdvanced ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
        </button>
      </div>

      <div className="flex items-center justify-between p-3 border border-border rounded-md bg-muted/50">
        <div className="flex flex-col space-y-1">
          <Label htmlFor="overrideWorkflowSettings" className="text-sm font-medium text-foreground">
            {t('imageToVideo.advanced.overrideWorkflowSettings')}
          </Label>
          <p className="text-xs text-muted-foreground">
            {t('imageToVideo.advanced.overrideWorkflowSettingsHelp')}
          </p>
        </div>
        <Switch
          id="overrideWorkflowSettings"
          checked={overrideWorkflowSettings}
          onCheckedChange={setOverrideWorkflowSettings}
        />
      </div>

      <div>
        <div className="flex justify-between items-center mb-1">
          <label htmlFor="workflow" className="block text-sm font-medium text-foreground">
            {t('imageToVideo.advanced.workflow')}
          </label>
          <button
            onClick={() => loadWorkflows()}
            disabled={isLoadingWorkflows || !config.apiUrl || !config.apiKey}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1 disabled:opacity-50"
            title={!config.apiUrl || !config.apiKey ? t('imageToVideo.advanced.workflowRefreshTooltip') : t('imageToVideo.advanced.workflowRefresh')}
          >
            <RefreshCw className={`h-3 w-3 ${isLoadingWorkflows ? 'animate-spin' : ''}`} />
            {t('imageToVideo.advanced.workflowRefresh')}
          </button>
        </div>
        <select
          id="workflow"
          value={workflow || DEFAULT_GENERATION_PARAMS.workflow}
          onChange={(e) => setWorkflow(e.target.value)}
          disabled={isLoadingWorkflows}
          className="w-full px-3 py-2 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent bg-background text-foreground disabled:opacity-50"
        >
          {availableWorkflows.length > 0 ? (
            availableWorkflows.map((workflowName) => (
              <option key={workflowName} value={workflowName}>
                {workflowName}
              </option>
            ))
          ) : (
            <>
              <option value="default">{t('imageToVideo.advanced.workflowDefault')}</option>
              <option value="realistic">{t('imageToVideo.advanced.workflowRealistic')}</option>
              <option value="anime">{t('imageToVideo.advanced.workflowAnime')}</option>
            </>
          )}
        </select>
      </div>

      {showAdvanced && overrideWorkflowSettings && (
        <>
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">{t('imageToVideo.advanced.size')}</label>
            <div className="grid grid-cols-2 gap-2 mb-2">
              <div>
                <label htmlFor="width" className="block text-xs text-muted-foreground mb-1">{t('imageToVideo.advanced.width')}</label>
                <input
                  id="width"
                  type="number"
                  value={effectiveWidth}
                  onChange={(e) => setWidth(parseInt(e.target.value) || 512)}
                  min="1"
                  max="2048"
                  className="w-full px-3 py-2 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent bg-background text-foreground"
                />
              </div>
              <div>
                <label htmlFor="height" className="block text-xs text-muted-foreground mb-1">{t('imageToVideo.advanced.height')}</label>
                <input
                  id="height"
                  type="number"
                  value={effectiveHeight}
                  onChange={(e) => setHeight(parseInt(e.target.value) || 512)}
                  min="1"
                  max="2048"
                  className="w-full px-3 py-2 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent bg-background text-foreground"
                />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="steps" className="block text-sm font-medium text-foreground mb-1">
              {t('imageToVideo.advanced.steps', { steps: effectiveSteps })}
            </label>
            <input
              id="steps"
              type="range"
              min="1"
              max="100"
              value={effectiveSteps}
              onChange={(e) => setSteps(parseInt(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <label htmlFor="cfgScale" className="block text-sm font-medium text-foreground mb-1">
              {t('imageToVideo.advanced.cfgScale', { scale: effectiveCfgScale.toFixed(1) })}
            </label>
            <input
              id="cfgScale"
              type="range"
              min="1"
              max="20"
              step="0.1"
              value={effectiveCfgScale}
              onChange={(e) => setCfgScale(parseFloat(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <label htmlFor="sampler" className="block text-sm font-medium text-foreground mb-1">{t('imageToVideo.advanced.sampler')}</label>
            <select
              id="sampler"
              value={effectiveSampler}
              onChange={(e) => setSamplerName(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent bg-background text-foreground"
            >
              {AVAILABLE_SAMPLERS.map((sampler) => (
                <option key={sampler} value={sampler}>
                  {sampler}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="seed" className="block text-sm font-medium text-foreground mb-1">{t('imageToVideo.advanced.seed')}</label>
            <div className="flex gap-2">
              <input
                id="seed"
                type="number"
                value={effectiveSeed}
                onChange={(e) => setSeed(parseInt(e.target.value) || -1)}
                placeholder={t('imageToVideo.advanced.seedPlaceholder')}
                className="flex-1 px-3 py-2 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent bg-background text-foreground"
              />
              <button
                onClick={handleRandomSeed}
                className="px-3 py-2 border border-border rounded-md hover:bg-muted transition-colors"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
