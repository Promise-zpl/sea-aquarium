'use client'

import { useState, useEffect } from 'react'
import { Wand2, Loader2 } from 'lucide-react'
import { useTranslation } from '@/hooks/useI18n'
import type { ImageUploadData, ImageToImageConfig } from '@/types/image-to-image'

interface GenerateButtonProps {
  onGenerate?: (prompt: string, negativePrompt?: string) => Promise<void>
  isLoading?: boolean
  disabled?: boolean
  prompt: string
  negativePrompt: string
  uploadedImage: ImageUploadData | null
  config: ImageToImageConfig
  workflow: string | null
}

export function GenerateButton({ 
  onGenerate, 
  isLoading, 
  disabled,
  prompt,
  negativePrompt,
  uploadedImage,
  config,
  workflow
}: GenerateButtonProps) {
  const { t } = useTranslation()
  const [validationError, setValidationError] = useState<string | null>(null)

  // 点击时验证所有必需条件
  const validateAndGenerate = async () => {
    setValidationError(null)
    
    // 验证 API 配置
    if (!config.apiUrl || !config.apiKey) {
      setValidationError(t('imageToImage.generate.configureApi'))
      return
    }

    // 验证图片
    if (!uploadedImage || !uploadedImage.file || !uploadedImage.preview || !uploadedImage.base64) {
      setValidationError(t('imageToImage.generate.uploadFirst'))
      return
    }

    // 验证提示词
    if (!prompt || !prompt.trim()) {
      setValidationError(t('imageToImage.generate.enterPrompt'))
      return
    }

    // 验证工作流（工作流可以为空，会使用默认值，所以这里不强制检查）
    // workflow 验证已移除，因为生成时会使用默认值

    // 所有验证通过，执行生成
    if (onGenerate) {
      try {
        await onGenerate(prompt, negativePrompt)
      } catch (error) {
        // 错误由 onGenerate 内部处理
        console.error('生成失败:', error)
      }
    }
  }

  // 只在生成中时禁用按钮
  const isGenerating = isLoading

  return (
    <div className="border border-border rounded-lg bg-card p-4">
      <h3 className="text-lg font-semibold text-foreground mb-4">{t('imageToImage.generate.title')}</h3>

      <div className="space-y-3">
        {/* 验证错误提示 */}
        {validationError && (
          <div className="p-3 bg-destructive/10 border border-destructive/20 text-destructive rounded-lg">
            <p className="text-sm">
              ⚠ {validationError}
            </p>
          </div>
        )}

        {/* 提示信息（仅在未点击时显示） */}
        {!validationError && (!config.apiUrl || !config.apiKey) && (
          <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg">
            <p className="text-sm text-orange-700">
              ⚠ {t('imageToImage.generate.configureApi')}
            </p>
          </div>
        )}

        {/* Generate Button - 始终保持可用（除了生成中） */}
        <button
          onClick={validateAndGenerate}
          disabled={isGenerating}
          className="w-full py-3 px-6 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium text-lg"
        >
          {isGenerating ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 inline animate-spin" />
              {t('imageToImage.generate.generating')}
            </>
          ) : (
            <>
              <Wand2 className="mr-2 h-4 w-4 inline" />
              {t('imageToImage.generate.button')}
            </>
          )}
        </button>

        {/* Instructions */}
        <div className="text-xs text-muted-foreground space-y-1">
          <p>• {t('imageToImage.generate.instruction.upload')}</p>
          <p>• {t('imageToImage.generate.instruction.describe')}</p>
          <p>• {t('imageToImage.generate.instruction.click')}</p>
        </div>
      </div>
    </div>
  )
}