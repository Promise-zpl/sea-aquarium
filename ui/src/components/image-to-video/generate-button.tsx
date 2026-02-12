'use client'

import { useTranslation } from '@/hooks/useI18n'

interface GenerateButtonProps {
  onGenerate: () => void
  isLoading: boolean
  disabled: boolean
  startFrame: any
  endFrame: any
  prompt: string
}

export function GenerateButton({ onGenerate, isLoading, disabled, startFrame, endFrame, prompt }: GenerateButtonProps) {
  const { t } = useTranslation()
  const isActuallyDisabled = disabled || isLoading || !startFrame || !endFrame || !prompt || !prompt.trim()

  const handleGenerate = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
    event.stopPropagation()

    if (isActuallyDisabled) {
      return
    }

    onGenerate()
  }

  return (
    <button
      onClick={handleGenerate}
      disabled={isActuallyDisabled}
      type="button"
      className="w-full py-3 px-6 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
    >
      {isLoading ? (
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
          <span className="flex items-center">
            {t('imageToVideo.generate.generating')}
            <span className="ml-1 animate-pulse">...</span>
          </span>
        </div>
      ) : (
        t('imageToVideo.generate.button')
      )}
    </button>
  )
}
