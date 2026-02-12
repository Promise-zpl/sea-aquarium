import { useI18n } from '@/contexts/i18n-context'
import { TranslationKey } from '@/lib/i18n/config'

// 重新导出useI18n hook，提供额外便利函数
export function useTranslation() {
  const { language, setLanguage, t, isRTL } = useI18n()

  // 格式化翻译，支持参数替换
  const formatTranslation = (key: TranslationKey, params?: Record<string, string | number>): string => {
    let translation = t(key)

    if (params) {
      Object.entries(params).forEach(([param, value]) => {
        translation = translation.replace(new RegExp(`\\{${param}\\}`, 'g'), String(value))
      })
    }

    return translation
  }

  // 复数形式处理（简单实现）
  const pluralize = (key: TranslationKey, count: number): string => {
    const translation = t(key)

    // 简单的英语复数处理（如果有必要可以扩展）
    if (language === 'en' && count !== 1) {
      // 这里可以根据需要添加更复杂的复数规则
      return translation.replace(/\b(item|message|error|result)\b/gi, '$1s')
    }

    return translation
  }

  // 获取当前语言的显示名称
  const getLanguageDisplayName = (): string => {
    const displayNames = {
      zh: '中文',
      en: 'English'
    }
    return displayNames[language] || language
  }

  return {
    language,
    setLanguage,
    t,
    formatTranslation,
    pluralize,
    isRTL,
    getLanguageDisplayName
  }
}

// 导出默认的useI18n以保持向后兼容
export { useI18n } from '@/contexts/i18n-context'