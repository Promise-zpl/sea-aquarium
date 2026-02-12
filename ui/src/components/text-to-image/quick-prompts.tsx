'use client'

import { useTranslation } from '@/hooks/useI18n'

interface QuickPrompt {
  id: string
  positive: string
  negative: string
  title: string
}

interface QuickPromptsProps {
  onSelect: (positive: string, negative: string) => void
}

// 默认的两组提示词
const DEFAULT_QUICK_PROMPTS: QuickPrompt[] = [
  {
    id: '1',
    title: '高质量写实',
    positive: 'masterpiece, best quality, highly detailed, 8k, professional photography, sharp focus, perfect lighting, realistic, photorealistic, ultra detailed',
    negative: 'blurry, low quality, distorted, watermark, text, signature, ugly, bad anatomy, deformed, disfigured, poorly drawn face, mutation, mutated, extra limb, missing limb, floating limbs, disconnected limbs, malformed hands, out of focus, long neck, long body, bad proportions, duplicate, cropped, worst quality, low quality, normal quality, jpeg artifacts, signature, watermark, username, artist name'
  },
  {
    id: '2',
    title: '动漫插画',
    positive: 'anime style, best quality, highly detailed, beautiful illustration, vibrant colors, soft lighting, detailed eyes, 4k, masterpiece',
    negative: 'realistic, photorealistic, blurry, low quality, distorted, watermark, text, signature, ugly, bad anatomy, deformed, disfigured, poorly drawn face, bad proportions, duplicate, cropped, worst quality, low quality, normal quality, jpeg artifacts'
  }
]

export function QuickPrompts({ onSelect }: QuickPromptsProps) {
  const { t } = useTranslation()

  const handleSelect = (prompt: QuickPrompt) => {
    onSelect(prompt.positive, prompt.negative)
    // 添加视觉反馈：滚动到提示词输入区域
    setTimeout(() => {
      const promptInput = document.getElementById('prompt')
      if (promptInput) {
        promptInput.scrollIntoView({ behavior: 'smooth', block: 'center' })
        promptInput.focus()
      }
    }, 100)
  }

  return (
    <div className="border border-border rounded-lg bg-card p-6 space-y-4 mt-6">
      <div>
        <h3 className="text-lg font-semibold text-foreground mb-2">
          {t('textToImage.quickPrompts.title')}
        </h3>
        <p className="text-sm text-muted-foreground">
          {t('textToImage.quickPrompts.description')}
        </p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {DEFAULT_QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt.id}
            onClick={() => handleSelect(prompt)}
            className="text-left p-5 border-2 border-border rounded-lg hover:border-primary hover:bg-primary/5 active:bg-primary/10 transition-all duration-200 group cursor-pointer"
          >
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-semibold text-base text-foreground group-hover:text-primary transition-colors">
                {prompt.title}
              </h4>
              <svg
                className="w-5 h-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 7l5 5m0 0l-5 5m5-5H6"
                />
              </svg>
            </div>
            <div className="space-y-3">
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-1.5">
                  {t('textToImage.quickPrompts.positive')}:
                </p>
                <p className="text-sm text-foreground line-clamp-2 leading-relaxed">
                  {prompt.positive}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-1.5">
                  {t('textToImage.quickPrompts.negative')}:
                </p>
                <p className="text-sm text-foreground line-clamp-2 leading-relaxed">
                  {prompt.negative}
                </p>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}

