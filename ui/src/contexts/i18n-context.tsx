'use client'

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { Language, TranslationKey, translations, DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from '@/lib/i18n/config'

interface I18nContextType {
  language: Language
  setLanguage: (language: Language) => void
  t: (key: TranslationKey, params?: Record<string, string | number>) => string
  isRTL: boolean
}

const I18nContext = createContext<I18nContextType | undefined>(undefined)

const getFallbackLanguages = (primary: Language): Language[] => {
  const prioritized: Language[] = []
  if (DEFAULT_LANGUAGE !== primary) {
    prioritized.push(DEFAULT_LANGUAGE)
  }
  SUPPORTED_LANGUAGES.forEach(({ code }) => {
    if (code !== primary && code !== DEFAULT_LANGUAGE) {
      prioritized.push(code)
    }
  })
  return prioritized
}

interface I18nProviderProps {
  children: ReactNode
  defaultLanguage?: Language
}

export function I18nProvider({ children, defaultLanguage = DEFAULT_LANGUAGE }: I18nProviderProps) {
  const [language, setLanguageState] = useState<Language>(defaultLanguage)

  // 从localStorage加载语言设置
  useEffect(() => {
    try {
      const savedLanguage = localStorage.getItem('ai-playground-language') as Language
      if (savedLanguage && ['zh', 'en'].includes(savedLanguage)) {
        setLanguageState(savedLanguage)
      }
    } catch (error) {
      console.warn('Failed to load language from localStorage:', error)
    }
  }, [])

  // 保存语言设置到localStorage
  const setLanguage = (newLanguage: Language) => {
    setLanguageState(newLanguage)
    try {
      localStorage.setItem('ai-playground-language', newLanguage)
    } catch (error) {
      console.warn('Failed to save language to localStorage:', error)
    }
  }

  // 翻译函数
  const formatTranslation = (template: string, params?: Record<string, string | number>) => {
    if (!params) return template
    return Object.keys(params).reduce((str, param) => {
      return str.replace(new RegExp(`\\{${param}\\}`, 'g'), String(params[param]))
    }, template)
  }

  const t = (key: TranslationKey, params?: Record<string, string | number>): string => {
    const translation = translations[language]?.[key]
    if (translation !== undefined) {
      return formatTranslation(translation, params)
    }

    const fallbacks = getFallbackLanguages(language)
    for (const fallbackLanguage of fallbacks) {
      const fallbackTranslation = translations[fallbackLanguage]?.[key]
      if (fallbackTranslation !== undefined) {
        return formatTranslation(fallbackTranslation, params)
      }
    }

    console.warn(`Translation not found for key: ${key}`)
    return key
  }

  // 是否为从右到左的语言（目前都不支持，但为将来扩展预留）
  const isRTL = false

  const value: I18nContextType = {
    language,
    setLanguage,
    t,
    isRTL
  }

  return (
    <I18nContext.Provider value={value}>
      {children}
    </I18nContext.Provider>
  )
}

// Hook for using i18n
export function useI18n() {
  const context = useContext(I18nContext)
  if (context === undefined) {
    throw new Error('useI18n must be used within an I18nProvider')
  }
  return context
}

// Helper function for direct translation (when context is not available)
export function translate(key: TranslationKey, language: Language = DEFAULT_LANGUAGE): string {
  const translation = translations[language]?.[key]
  if (translation !== undefined) {
    return translation
  }

  const fallbacks = getFallbackLanguages(language)
  for (const fallbackLanguage of fallbacks) {
    const fallbackTranslation = translations[fallbackLanguage]?.[key]
    if (fallbackTranslation !== undefined) {
      return fallbackTranslation
    }
  }

  console.warn(`Translation not found for key: ${key}`)
  return key
}