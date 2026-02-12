'use client'

import { useState, useEffect } from 'react'
import type { TextToVideoConfig } from '@/types/text-to-video'
import { useTranslation } from '@/hooks/useI18n'

interface ApiSettingsProps {
  config: TextToVideoConfig
  onSave: (config: TextToVideoConfig) => void
}

export function ApiSettings({ config, onSave }: ApiSettingsProps) {
  const { t } = useTranslation()
  const [localConfig, setLocalConfig] = useState<TextToVideoConfig>(config)
  const [isExpanded, setIsExpanded] = useState(false)

  // 当外部 config 更新时，同步更新 localConfig
  useEffect(() => {
    setLocalConfig(config)
  }, [config])

  const handleSave = (event: React.MouseEvent<HTMLButtonElement>) => {
    // Prevent any form submission behavior
    event.preventDefault()
    event.stopPropagation()

    // 直接保存，让父组件处理验证
    onSave(localConfig)
    setIsExpanded(false)
  }

  const handleReset = (event: React.MouseEvent<HTMLButtonElement>) => {
    // Prevent any form submission behavior
    event.preventDefault()
    event.stopPropagation()

    setLocalConfig(config)
    setIsExpanded(false)
  }

  const isConfigValid = localConfig.apiUrl.trim() !== '' && localConfig.apiKey.trim() !== ''

  return (
    <div className="border border-border rounded-lg bg-card p-4">
      <div className="flex justify-between items-center mb-2">
        <h3 className="text-lg font-semibold text-foreground">{t('textToVideo.api.title')}</h3>
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="text-muted-foreground hover:text-foreground transition-colors"
        >
          {isExpanded ? t('textToVideo.api.collapse') : t('textToVideo.api.expand')}
        </button>
      </div>

      {!isExpanded ? (
        <div className="text-sm text-muted-foreground">
          {isConfigValid ? (
            <span className="text-green-600">{t('textToVideo.api.configured')}</span>
          ) : (
            <span className="text-orange-600">{t('textToVideo.api.notConfigured')}</span>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <label htmlFor="apiUrl" className="block text-sm font-medium text-foreground mb-1">
              {t('textToVideo.api.url')}
            </label>
            <input
              id="apiUrl"
              type="url"
              value={localConfig.apiUrl}
              onChange={(e) => setLocalConfig({ ...localConfig, apiUrl: e.target.value })}
              placeholder={t('textToVideo.api.urlPlaceholder')}
              className="w-full px-3 py-2 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent bg-background text-foreground"
            />
            <p className="text-xs text-muted-foreground mt-1">
              {t('textToVideo.api.urlDescription')}
            </p>
          </div>

          <div>
            <label htmlFor="apiKey" className="block text-sm font-medium text-foreground mb-1">
              {t('textToVideo.api.key')}
            </label>
            <input
              id="apiKey"
              type="password"
              value={localConfig.apiKey}
              onChange={(e) => setLocalConfig({ ...localConfig, apiKey: e.target.value })}
              placeholder={t('textToVideo.api.keyPlaceholder')}
              className="w-full px-3 py-2 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent bg-background text-foreground"
            />
            <p className="text-xs text-muted-foreground mt-1">
              {t('textToVideo.api.keyDescription')}
            </p>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={handleSave}
              disabled={!isConfigValid}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {t('textToVideo.api.save')}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2 bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/90 transition-colors"
            >
              {t('textToVideo.api.cancel')}
            </button>
          </div>

          {!isConfigValid && (
            <div className="text-sm text-destructive mt-2">
              {t('textToVideo.api.validationError')}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
