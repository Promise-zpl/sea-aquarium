'use client'

import { useState } from 'react'
import { useTranslation } from '@/hooks/useI18n'

interface PromptInputProps {
  prompt: string
  negativePrompt: string
  onPromptChange: (value: string) => void
  onNegativePromptChange: (value: string) => void
}

export function PromptInput({ prompt, negativePrompt, onPromptChange, onNegativePromptChange }: PromptInputProps) {
  const { t } = useTranslation()
  const [showNegativePrompt, setShowNegativePrompt] = useState(false)

  return (
    <div className="border border-border rounded-lg bg-card p-4 space-y-4">
      <h3 className="text-lg font-semibold text-foreground">{t('imageToImage.prompt.title')}</h3>

      <div>
        <label htmlFor="prompt" className="block text-sm font-medium text-foreground mb-1">
          {t('imageToImage.prompt.label')}
        </label>
        <textarea
          id="prompt"
          value={prompt}
          onChange={(e) => onPromptChange(e.target.value)}
          placeholder={t('imageToImage.prompt.placeholder')}
          className="w-full px-3 py-2 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent bg-background text-foreground resize-none"
          rows={3}
        />
        <p className="text-xs text-muted-foreground mt-1">
          {t('imageToImage.prompt.description')}
        </p>
      </div>

      <div>
        <div className="flex justify-between items-center mb-1">
          <label htmlFor="negativePrompt" className="block text-sm font-medium text-foreground">
            {t('imageToImage.prompt.negative.label')}
          </label>
          <button
            onClick={() => setShowNegativePrompt(!showNegativePrompt)}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            {showNegativePrompt ? t('imageToImage.prompt.negative.hide') : t('imageToImage.prompt.negative.show')}
          </button>
        </div>

        {showNegativePrompt && (
          <textarea
            id="negativePrompt"
            value={negativePrompt}
            onChange={(e) => onNegativePromptChange(e.target.value)}
            placeholder={t('imageToImage.prompt.negative.placeholder')}
            className="w-full px-3 py-2 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent bg-background text-foreground resize-none"
            rows={2}
          />
        )}
        <p className="text-xs text-muted-foreground mt-1">
          {t('imageToImage.prompt.negative.description')}
        </p>
      </div>

      {/* Examples */}
      <div className="p-3 bg-muted/50 rounded-lg">
        <p className="text-xs font-medium text-foreground mb-2">{t('imageToImage.prompt.examples.title')}:</p>
        <ul className="text-xs text-muted-foreground space-y-1">
          <li>• {t('imageToImage.prompt.examples.watercolor')}</li>
          <li>• {t('imageToImage.prompt.examples.winter')}</li>
          <li>• {t('imageToImage.prompt.examples.vintage')}</li>
          <li>• {t('imageToImage.prompt.examples.anime')}</li>
          <li>• {t('imageToImage.prompt.examples.beach')}</li>
        </ul>
      </div>
    </div>
  )
}