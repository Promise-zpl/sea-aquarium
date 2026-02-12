'use client'

import { useState, useEffect } from 'react'
import type { TextToImageConfig } from '@/types/text-to-image'
import { useTranslation } from '@/hooks/useI18n'

interface PromptInputProps {
  prompt: string
  negativePrompt: string
  setPrompt: (value: string) => void
  setNegativePrompt: (value: string) => void
  config: TextToImageConfig
}

export function PromptInput({ prompt, negativePrompt, setPrompt, setNegativePrompt, config }: PromptInputProps) {
  const { t } = useTranslation()
  const [showNegativePrompt, setShowNegativePrompt] = useState(false)

  const isDisabled = !config.apiUrl || !config.apiKey

  // 当负面提示词有值时，自动展开
  useEffect(() => {
    if (negativePrompt && negativePrompt.trim()) {
      setShowNegativePrompt(true)
    }
  }, [negativePrompt])

  return (
    <div className="border border-border rounded-lg bg-card p-4 space-y-4">
      <h3 className="text-lg font-semibold text-foreground">{t('textToImage.prompt.title')}</h3>

      <div>
        <label htmlFor="prompt" className="block text-sm font-medium text-foreground mb-1">
          {t('textToImage.prompt.positive')}
        </label>
        <textarea
          id="prompt"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={t('textToImage.prompt.positivePlaceholder')}
          disabled={isDisabled}
          className="w-full px-3 py-2 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent bg-background text-foreground resize-none disabled:opacity-50 disabled:cursor-not-allowed"
          rows={3}
        />
        <p className="text-xs text-muted-foreground mt-1">
          {isDisabled ? t('textToImage.prompt.positiveDisabled') : t('textToImage.prompt.positiveHelp')}
        </p>
      </div>

      <div>
        <div className="flex justify-between items-center mb-1">
          <label htmlFor="negativePrompt" className="block text-sm font-medium text-foreground">
            {t('textToImage.prompt.negative')}
          </label>
          <button
            onClick={() => setShowNegativePrompt(!showNegativePrompt)}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            {showNegativePrompt ? t('textToImage.prompt.hide') : t('textToImage.prompt.show')}
          </button>
        </div>

        {showNegativePrompt && (
          <textarea
            id="negativePrompt"
            value={negativePrompt}
            onChange={(e) => setNegativePrompt(e.target.value)}
            placeholder={t('textToImage.prompt.negativePlaceholder')}
            disabled={isDisabled}
            className="w-full px-3 py-2 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent bg-background text-foreground resize-none disabled:opacity-50 disabled:cursor-not-allowed"
            rows={2}
          />
        )}
        <p className="text-xs text-muted-foreground mt-1">
          {t('textToImage.prompt.negativeHelp')}
        </p>
      </div>
    </div>
  )
}