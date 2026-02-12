'use client'

import { useState } from 'react'
import type { ImageToVideoConfig } from '@/types/image-to-video'
import { useTranslation } from '@/hooks/useI18n'

interface PromptInputProps {
  prompt: string
  negativePrompt: string
  setPrompt: (value: string) => void
  setNegativePrompt: (value: string) => void
  config: ImageToVideoConfig
}

export function PromptInput({ prompt, negativePrompt, setPrompt, setNegativePrompt, config }: PromptInputProps) {
  const { t } = useTranslation()
  const [showNegativePrompt, setShowNegativePrompt] = useState(false)

  const isDisabled = !config.apiUrl || !config.apiKey

  return (
    <div className="border border-border rounded-lg bg-card p-4 space-y-4">
      <h3 className="text-lg font-semibold text-foreground">{t('imageToVideo.prompt.title')}</h3>

      <div>
        <label htmlFor="prompt" className="block text-sm font-medium text-foreground mb-1">
          {t('imageToVideo.prompt.positive')} <span className="text-destructive">*</span>
        </label>
        <textarea
          id="prompt"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={t('imageToVideo.prompt.positivePlaceholder')}
          disabled={isDisabled}
          required
          className="w-full px-3 py-2 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent bg-background text-foreground resize-none disabled:opacity-50 disabled:cursor-not-allowed"
          rows={3}
        />
        <p className="text-xs text-muted-foreground mt-1">
          {isDisabled ? t('imageToVideo.prompt.positiveDisabled') : t('imageToVideo.prompt.positiveHelp')}
        </p>
      </div>

      <div>
        <div className="flex justify-between items-center mb-1">
          <label htmlFor="negativePrompt" className="block text-sm font-medium text-foreground">
            {t('imageToVideo.prompt.negative')}
          </label>
          <button
            onClick={() => setShowNegativePrompt(!showNegativePrompt)}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            {showNegativePrompt ? t('imageToVideo.prompt.hide') : t('imageToVideo.prompt.show')}
          </button>
        </div>

        {showNegativePrompt && (
          <textarea
            id="negativePrompt"
            value={negativePrompt}
            onChange={(e) => setNegativePrompt(e.target.value)}
            placeholder={t('imageToVideo.prompt.negativePlaceholder')}
            disabled={isDisabled}
            className="w-full px-3 py-2 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent bg-background text-foreground resize-none disabled:opacity-50 disabled:cursor-not-allowed"
            rows={2}
          />
        )}
        <p className="text-xs text-muted-foreground mt-1">
          {t('imageToVideo.prompt.negativeHelp')}
        </p>
      </div>
    </div>
  )
}
