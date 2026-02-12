export type Language = 'zh' | 'en'

export interface LanguageConfig {
  code: Language
  name: string
  nativeName: string
  flag: string
}

export const SUPPORTED_LANGUAGES: LanguageConfig[] = [
  {
    code: 'zh',
    name: 'Chinese',
    nativeName: '中文',
    flag: '🇨🇳'
  },
  {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    flag: '🇺🇸'
  }
]

export const DEFAULT_LANGUAGE: Language = 'en'

import { zhTranslations } from './zh'
import { enTranslations } from './en'

export type TranslationKey = keyof typeof zhTranslations

type TranslationMap = Partial<Record<TranslationKey, string>>

export const translations: Record<Language, TranslationMap> = {
  zh: zhTranslations,
  en: enTranslations
}