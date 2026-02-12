'use client'

import { useState, useEffect } from 'react'
import type { ImageToVideoConfig } from '@/types/image-to-video'
import { useTranslation } from '@/hooks/useI18n'

interface ApiSettingsProps {
  config: ImageToVideoConfig
  onSave: (config: ImageToVideoConfig) => void
}

export function ApiSettings({ config, onSave }: ApiSettingsProps) {
  const { t } = useTranslation()
  const [localConfig, setLocalConfig] = useState<ImageToVideoConfig>(config)
  const [isExpanded, setIsExpanded] = useState(false)

  useEffect(() => {
    setLocalConfig(config)
  }, [config])

  const handleSave = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
    event.stopPropagation()
    onSave(localConfig)
    setIsExpanded(false)
  }

  const handleReset = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
    event.stopPropagation()
    setLocalConfig(config)
    setIsExpanded(false)
  }

  const isConfigValid = localConfig.apiUrl.trim() !== '' && localConfig.apiKey.trim() !== ''

  return (
    <div className="border border-border rounded-lg bg-card p-4">
      <div className="flex justify-between items-center mb-2">
        <h3 className="text-lg font-semibold text-foreground">{t('imageToVideo.api.title')}</h3>
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="text-muted-foreground hover:text-foreground transition-colors"
        >
          {isExpanded ? t('imageToVideo.api.collapse') : t('imageToVideo.api.expand')}
        </button>
      </div>

      {!isExpanded ? (
        <div className="text-sm text-muted-foreground">
          {isConfigValid ? (
            <span className="text-green-600">{t('imageToVideo.api.configured')}</span>
          ) : (
            <span className="text-orange-600">{t('imageToVideo.api.notConfigured')}</span>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <label htmlFor="apiUrl" className="block text-sm font-medium text-foreground mb-1">
              {t('imageToVideo.api.url')}
            </label>
            <input
              id="apiUrl"
              type="url"
              value={localConfig.apiUrl}
              onChange={(e) => setLocalConfig({ ...localConfig, apiUrl: e.target.value })}
              placeholder={t('imageToVideo.api.urlPlaceholder')}
              className="w-full px-3 py-2 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent bg-background text-foreground"
            />
            <p className="text-xs text-muted-foreground mt-1">
              {t('imageToVideo.api.urlDescription')}
            </p>
          </div>

          <div>
            <label htmlFor="apiKey" className="block text-sm font-medium text-foreground mb-1">
              {t('imageToVideo.api.key')}
            </label>
            <input
              id="apiKey"
              type="password"
              value={localConfig.apiKey}
              onChange={(e) => setLocalConfig({ ...localConfig, apiKey: e.target.value })}
              placeholder={t('imageToVideo.api.keyPlaceholder')}
              className="w-full px-3 py-2 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent bg-background text-foreground"
            />
            <p className="text-xs text-muted-foreground mt-1">
              {t('imageToVideo.api.keyDescription')}
            </p>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={handleSave}
              disabled={!isConfigValid}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {t('imageToVideo.api.save')}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2 bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/90 transition-colors"
            >
              {t('imageToVideo.api.cancel')}
            </button>
          </div>

          {!isConfigValid && (
            <div className="text-sm text-destructive mt-2">
              {t('imageToVideo.api.validationError')}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
