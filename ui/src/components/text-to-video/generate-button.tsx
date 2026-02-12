'use client'

import { useTranslation } from '@/hooks/useI18n'

interface GenerateButtonProps {
  onGenerate: () => void
  isLoading: boolean
  disabled: boolean
  prompt: string
}

export function GenerateButton({ onGenerate, isLoading, disabled, prompt }: GenerateButtonProps) {
  const { t } = useTranslation()
  // 只检查正向提示词是否填写，其他验证由 generateVideo 函数内部处理
  const isActuallyDisabled = disabled || isLoading || !prompt?.trim()

  const handleGenerate = (event: React.MouseEvent<HTMLButtonElement>) => {
    // Prevent any form submission or event bubbling
    event.preventDefault()
    event.stopPropagation()

    // If button is disabled, do absolutely nothing - don't show any errors
    if (isActuallyDisabled) {
      return
    }

    // Only if button is actually clicked and enabled, proceed with generation
    onGenerate()
  }

  return (
    <button
      onClick={handleGenerate}
      disabled={isActuallyDisabled}
      type="button" // Prevent form submission
      className="w-full py-3 px-6 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
    >
      {isLoading ? (
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
          <span className="flex items-center">
            {t('textToVideo.generate.generating')}
            <span className="ml-1 animate-pulse">...</span>
          </span>
        </div>
      ) : (
        t('textToVideo.generate.title')
      )}
    </button>
  )
}
