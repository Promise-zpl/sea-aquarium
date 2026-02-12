'use client'

import { useState, useMemo, useEffect } from 'react'
import { useTranslation } from '@/hooks/useI18n'
import {
  SIZE_PRESETS,
  AVAILABLE_SAMPLERS,
  DEFAULT_GENERATION_PARAMS,
  type ImageFormat
} from '@/types/text-to-image'
import { ChevronDown, ChevronUp, RefreshCw } from 'lucide-react'
import type { ImageToImageConfig } from '@/types/image-to-image'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'

interface AdvancedSettingsProps {
  workflow: string | null
  width: number | null
  height: number | null
  steps: number | null
  cfgScale: number | null
  seed: number | null
  samplerName: string | null
  batchSize: number | null
  outputFormat: ImageFormat | null
  availableWorkflows: string[]
  isLoadingWorkflows: boolean
  overrideWorkflowSettings: boolean
  onWorkflowChange: (value: string | null) => void
  onWidthChange: (value: number | null) => void
  onHeightChange: (value: number | null) => void
  onStepsChange: (value: number | null) => void
  onCfgScaleChange: (value: number | null) => void
  onSeedChange: (value: number | null) => void
  onSamplerNameChange: (value: string | null) => void
  onBatchSizeChange: (value: number | null) => void
  onOutputFormatChange: (value: ImageFormat | null) => void
  onOverrideWorkflowSettingsChange: (value: boolean) => void
  onRefreshWorkflows: () => Promise<void>
  config: ImageToImageConfig
}

export function AdvancedSettings({
  workflow,
  width,
  height,
  steps,
  cfgScale,
  seed,
  samplerName,
  batchSize,
  outputFormat,
  availableWorkflows,
  isLoadingWorkflows,
  overrideWorkflowSettings,
  onWorkflowChange,
  onWidthChange,
  onHeightChange,
  onStepsChange,
  onCfgScaleChange,
  onSeedChange,
  onSamplerNameChange,
  onBatchSizeChange,
  onOutputFormatChange,
  onOverrideWorkflowSettingsChange,
  onRefreshWorkflows,
  config
}: AdvancedSettingsProps) {
  const { t } = useTranslation()

  const [showAdvanced, setShowAdvanced] = useState(false)
  // 跟踪当前选中的尺寸预设，null 表示使用自定义值
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null)
  // 跟踪用户是否正在手动输入（用于区分手动输入和预设选择）
  const [isManualInput, setIsManualInput] = useState(false)

  const handleRandomSeed = () => {
    onSeedChange(Math.floor(Math.random() * 1000000))
  }

  const handleSizePresetChange = (presetWidth: number, presetHeight: number, presetName?: string) => {
    setIsManualInput(false) // 标记为预设选择，不是手动输入
    onWidthChange(presetWidth)
    onHeightChange(presetHeight)
    setSelectedPreset(presetName || null)
  }

  // 检查当前宽高是否匹配某个预设
  const currentPreset = useMemo(() => {
    const currentWidth = width ?? DEFAULT_GENERATION_PARAMS.width ?? 512
    const currentHeight = height ?? DEFAULT_GENERATION_PARAMS.height ?? 512

    const matchedPreset = SIZE_PRESETS.find(
      preset => preset.width === currentWidth && preset.height === currentHeight
    )

    return matchedPreset?.name || null
  }, [width, height])

  // 当宽高变化时，如果匹配预设且不是手动输入，则更新选中状态
  useEffect(() => {
    if (!isManualInput && currentPreset) {
      // 只有在不是手动输入的情况下，才自动选中匹配的预设
      setSelectedPreset(currentPreset)
    } else if (isManualInput && !currentPreset) {
      // 手动输入且不匹配预设时，标记为自定义
      setSelectedPreset(null)
    }
  }, [currentPreset, width, height, isManualInput])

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
        <h3 className="text-lg font-semibold text-foreground">{t('imageToImage.advanced.title')}</h3>
        <button
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="text-muted-foreground hover:text-foreground transition-colors"
        >
          {showAdvanced ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
        </button>
      </div>

      {/* Override Workflow Settings Switch */}
      <div className="flex items-center justify-between p-3 border border-border rounded-md bg-muted/50">
        <div className="flex flex-col space-y-1">
          <Label htmlFor="overrideWorkflowSettings" className="text-sm font-medium text-foreground">
            {t('imageToImage.advanced.overrideWorkflowSettings')}
          </Label>
          <p className="text-xs text-muted-foreground">
            {t('imageToImage.advanced.overrideWorkflowSettingsHelp')}
          </p>
        </div>
        <Switch
          id="overrideWorkflowSettings"
          checked={overrideWorkflowSettings}
          onCheckedChange={onOverrideWorkflowSettingsChange}
        />
      </div>

      {/* Workflow (always shown) */}
      <div>
        <div className="flex justify-between items-center mb-1">
          <label htmlFor="workflow" className="block text-sm font-medium text-foreground">
            {t('imageToImage.advanced.workflow')}
          </label>
          <button
            onClick={() => onRefreshWorkflows()}
            disabled={isLoadingWorkflows || !config.apiUrl || !config.apiKey}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1 disabled:opacity-50"
            title={!config.apiUrl || !config.apiKey ? t('imageToImage.advanced.workflowRefreshTooltip') : t('imageToImage.advanced.workflowRefresh')}
          >
            <RefreshCw className={`h-3 w-3 ${isLoadingWorkflows ? 'animate-spin' : ''}`} />
            {t('imageToImage.advanced.workflowRefresh')}
          </button>
        </div>
        <select
          id="workflow"
          value={workflow || DEFAULT_GENERATION_PARAMS.workflow}
          onChange={(e) => {
            console.log('🔄 工作流选择变化:', {
              oldValue: workflow,
              newValue: e.target.value,
              availableWorkflows: availableWorkflows
            });
            onWorkflowChange(e.target.value);
          }}
          disabled={isLoadingWorkflows}
          className="w-full px-3 py-2 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent bg-background text-foreground disabled:opacity-50"
        >
          {availableWorkflows.length > 0 ? (
            <>
              {availableWorkflows.map((workflowName) => (
                <option key={workflowName} value={workflowName}>
                  {workflowName}
                </option>
              ))}
            </>
          ) : (
            <>
              <option value="default">{t('imageToImage.advanced.workflowDefault')}</option>
              <option value="realistic">{t('imageToImage.advanced.workflowRealistic')}</option>
              <option value="anime">{t('imageToImage.advanced.workflowAnime')}</option>
              <option value="artistic">{t('imageToImage.advanced.workflowArtistic')}</option>
              <option value="fantasy">{t('imageToImage.advanced.workflowFantasy')}</option>
            </>
          )}
        </select>
        <p className="text-xs text-muted-foreground mt-1">
          {!config.apiUrl || !config.apiKey
            ? t('imageToImage.advanced.workflowHelp')
            : isLoadingWorkflows
              ? t('imageToImage.advanced.workflowLoading')
              : availableWorkflows.length > 0
                ? t('imageToImage.advanced.workflowLoaded', { count: availableWorkflows.length })
                : t('imageToImage.advanced.workflowEmpty')
          }
        </p>
      </div>

      {showAdvanced && (
        <>
          {/* Image Size */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">
              {t('imageToImage.advanced.size')}
            </label>
            <div className="grid grid-cols-2 gap-2 mb-2">
              <div>
                <label htmlFor="width" className="block text-xs text-muted-foreground mb-1">{t('imageToImage.advanced.width')}</label>
                <input
                  id="width"
                  type="number"
                  value={effectiveWidth}
                  onChange={(e) => {
                    const value = e.target.value
                    setIsManualInput(true) // 标记为手动输入
                    console.log(`[AdvancedSettings] Width onChange:`, { value, inputElement: e.target })
                    if (value === '') {
                      // 允许清空输入，设置为默认值
                      console.log(`[AdvancedSettings] Width onChange: 设置为默认值`)
                      onWidthChange(DEFAULT_GENERATION_PARAMS.width ?? 512)
                      setSelectedPreset(null) // 标记为自定义
                      return
                    }
                    const numValue = parseInt(value, 10)
                    if (!isNaN(numValue)) {
                      // 允许输入任意数字，不立即调整
                      console.log(`[AdvancedSettings] Width onChange: 调用 setWidth(${numValue})`)
                      onWidthChange(numValue)
                      // 用户手动输入时，标记为自定义
                      setSelectedPreset(null)
                    } else {
                      console.log(`[AdvancedSettings] Width onChange: 无效的数字值`)
                    }
                  }}
                  onBlur={(e) => {
                    // 失去焦点时，只验证值是否有效，不自动调整
                    const value = e.target.value
                    console.log(`[AdvancedSettings] Width onBlur:`, { value, inputElement: e.target })
                    if (value === '' || isNaN(parseInt(value, 10))) {
                      console.log(`[AdvancedSettings] Width onBlur: 设置为默认值`)
                      onWidthChange(DEFAULT_GENERATION_PARAMS.width ?? 512)
                      setSelectedPreset(null)
                      setIsManualInput(false) // 重置手动输入标记
                    } else {
                      const numValue = parseInt(value, 10)
                      // 只进行范围限制，不调整为 8 的倍数，保持用户输入的值
                      const clampedValue = Math.max(1, Math.min(2048, numValue))
                      console.log(`[AdvancedSettings] Width onBlur: 保持值 ${numValue} (限制范围后: ${clampedValue}), 调用 setWidth(${clampedValue})`)
                      onWidthChange(clampedValue)
                      // 检查是否匹配预设，但保持自定义状态（因为这是手动输入的结果）
                      const matchedPreset = SIZE_PRESETS.find(
                        preset => preset.width === clampedValue && preset.height === effectiveHeight
                      )
                      // 即使匹配预设，也保持自定义状态，因为这是用户手动输入的结果
                      setSelectedPreset(null)
                      setIsManualInput(false) // 重置手动输入标记
                    }
                  }}
                  min="1"
                  max="2048"
                  className="w-full px-3 py-2 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent bg-background text-foreground"
                />
              </div>
              <div>
                <label htmlFor="height" className="block text-xs text-muted-foreground mb-1">{t('imageToImage.advanced.height')}</label>
                <input
                  id="height"
                  type="number"
                  value={effectiveHeight}
                  onChange={(e) => {
                    const value = e.target.value
                    setIsManualInput(true) // 标记为手动输入
                    console.log(`[AdvancedSettings] Height onChange:`, { value, inputElement: e.target })
                    if (value === '') {
                      // 允许清空输入，设置为默认值
                      console.log(`[AdvancedSettings] Height onChange: 设置为默认值`)
                      onHeightChange(DEFAULT_GENERATION_PARAMS.height ?? 512)
                      setSelectedPreset(null) // 标记为自定义
                      return
                    }
                    const numValue = parseInt(value, 10)
                    if (!isNaN(numValue)) {
                      // 允许输入任意数字，不立即调整
                      console.log(`[AdvancedSettings] Height onChange: 调用 setHeight(${numValue})`)
                      onHeightChange(numValue)
                      // 用户手动输入时，标记为自定义
                      setSelectedPreset(null)
                    } else {
                      console.log(`[AdvancedSettings] Height onChange: 无效的数字值`)
                    }
                  }}
                  onBlur={(e) => {
                    // 失去焦点时，只验证值是否有效，不自动调整
                    const value = e.target.value
                    console.log(`[AdvancedSettings] Height onBlur:`, { value, inputElement: e.target })
                    if (value === '' || isNaN(parseInt(value, 10))) {
                      console.log(`[AdvancedSettings] Height onBlur: 设置为默认值`)
                      onHeightChange(DEFAULT_GENERATION_PARAMS.height ?? 512)
                      setSelectedPreset(null)
                      setIsManualInput(false) // 重置手动输入标记
                    } else {
                      const numValue = parseInt(value, 10)
                      // 只进行范围限制，不调整为 8 的倍数，保持用户输入的值
                      const clampedValue = Math.max(1, Math.min(2048, numValue))
                      console.log(`[AdvancedSettings] Height onBlur: 保持值 ${numValue} (限制范围后: ${clampedValue}), 调用 setHeight(${clampedValue})`)
                      onHeightChange(clampedValue)
                      // 检查是否匹配预设，但保持自定义状态（因为这是手动输入的结果）
                      const matchedPreset = SIZE_PRESETS.find(
                        preset => preset.width === effectiveWidth && preset.height === clampedValue
                      )
                      // 即使匹配预设，也保持自定义状态，因为这是用户手动输入的结果
                      setSelectedPreset(null)
                      setIsManualInput(false) // 重置手动输入标记
                    }
                  }}
                  min="1"
                  max="2048"
                  className="w-full px-3 py-2 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent bg-background text-foreground"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-1">
              {/* 自定义选项 */}
              <button
                onClick={() => {
                  // 自定义选项不改变当前值，只是标记为自定义
                  setSelectedPreset(null)
                }}
                className={`text-xs px-2 py-1 border rounded transition-colors ${
                  selectedPreset === null
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'border-border hover:bg-muted'
                }`}
                title={t('imageToImage.advanced.custom')}
              >
                {t('imageToImage.advanced.custom')}
              </button>
              {/* 预设选项 */}
              {SIZE_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  onClick={() => handleSizePresetChange(preset.width, preset.height, preset.name)}
                  className={`text-xs px-2 py-1 border rounded transition-colors ${
                    selectedPreset === preset.name
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'border-border hover:bg-muted'
                  }`}
                  title={`${preset.width}x${preset.height}`}
                >
                  {preset.name}
                </button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {t('imageToImage.advanced.sizeHelp')}
            </p>
          </div>

          {/* Generation Steps */}
          <div>
            <label htmlFor="steps" className="block text-sm font-medium text-foreground mb-1">
              {t('imageToImage.advanced.steps', { steps: effectiveSteps })}
            </label>
            <input
              id="steps"
              type="range"
              min="1"
              max="100"
              value={effectiveSteps}
              onChange={(e) => onStepsChange(parseInt(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{t('imageToImage.advanced.stepsMin')}</span>
              <span>{t('imageToImage.advanced.stepsMax')}</span>
            </div>
          </div>

          {/* CFG Scale */}
          <div>
            <label htmlFor="cfgScale" className="block text-sm font-medium text-foreground mb-1">
              {t('imageToImage.advanced.cfgScale', { scale: effectiveCfgScale.toFixed(1) })}
            </label>
            <input
              id="cfgScale"
              type="range"
              min="1"
              max="20"
              step="0.1"
              value={effectiveCfgScale}
              onChange={(e) => onCfgScaleChange(parseFloat(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{t('imageToImage.advanced.cfgMin')}</span>
              <span>{t('imageToImage.advanced.cfgMax')}</span>
            </div>
          </div>

          {/* Sampler */}
          <div>
            <label htmlFor="sampler" className="block text-sm font-medium text-foreground mb-1">
              {t('imageToImage.advanced.sampler')}
            </label>
            <select
              id="sampler"
              value={effectiveSampler}
              onChange={(e) => onSamplerNameChange(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent bg-background text-foreground"
            >
              {AVAILABLE_SAMPLERS.map((sampler) => (
                <option key={sampler} value={sampler}>
                  {sampler}
                </option>
              ))}
            </select>
            <p className="text-xs text-muted-foreground mt-1">
              {t('imageToImage.advanced.samplerHelp')}
            </p>
          </div>

          {/* Seed */}
          <div>
            <label htmlFor="seed" className="block text-sm font-medium text-foreground mb-1">
              {t('imageToImage.advanced.seed')}
            </label>
            <div className="flex gap-2">
              <input
                id="seed"
                type="number"
                value={effectiveSeed}
                onChange={(e) => onSeedChange(parseInt(e.target.value) || -1)}
                placeholder={t('imageToImage.advanced.seedPlaceholder')}
                className="flex-1 px-3 py-2 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent bg-background text-foreground"
              />
              <button
                onClick={handleRandomSeed}
                className="px-3 py-2 border border-border rounded-md hover:bg-muted transition-colors"
                title={t('imageToImage.advanced.seedRandom')}
              >
                <RefreshCw className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {t('imageToImage.advanced.seedHelp')}
            </p>
          </div>

          {/* Batch Size */}
          <div>
            <label htmlFor="batchSize" className="block text-sm font-medium text-foreground mb-1">
              {t('imageToImage.advanced.batchSize', { batch: effectiveBatchSize })}
            </label>
            <input
              id="batchSize"
              type="range"
              min="1"
              max="4"
              value={effectiveBatchSize}
              onChange={(e) => onBatchSizeChange(parseInt(e.target.value))}
              className="w-full"
            />
            <p className="text-xs text-muted-foreground mt-1">
              {t('imageToImage.advanced.batchSizeHelp')}
            </p>
          </div>

          {/* Output Format */}
          <div>
            <label htmlFor="outputFormat" className="block text-sm font-medium text-foreground mb-1">
              {t('imageToImage.advanced.outputFormat')}
            </label>
            <select
              id="outputFormat"
              value={effectiveOutputFormat}
              onChange={(e) => onOutputFormatChange(e.target.value as ImageFormat)}
              className="w-full px-3 py-2 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent bg-background text-foreground"
            >
              <option value="png">{t('imageToImage.advanced.formatPng')}</option>
              <option value="jpeg">{t('imageToImage.advanced.formatJpeg')}</option>
              <option value="webp">{t('imageToImage.advanced.formatWebp')}</option>
            </select>
            <p className="text-xs text-muted-foreground mt-1">
              {t('imageToImage.advanced.outputFormatHelp')}
            </p>
          </div>
        </>
      )}
    </div>
  )
}