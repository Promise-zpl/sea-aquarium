'use client'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useTranslation } from '@/hooks/useI18n'
import { SUPPORTED_LANGUAGES, Language } from '@/lib/i18n/config'
import { Globe, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

interface LanguageSelectorProps {
  variant?: 'default' | 'ghost' | 'outline' | 'secondary' | 'destructive' | 'link'
  size?: 'default' | 'sm' | 'lg' | 'icon'
  showFlag?: boolean
  showText?: boolean
  className?: string
}

export function LanguageSelector({
  variant = 'ghost',
  size = 'default',
  showFlag = true,
  showText = true,
  className
}: LanguageSelectorProps) {
  const { language, setLanguage, t } = useTranslation()

  const currentLanguage = SUPPORTED_LANGUAGES.find(lang => lang.code === language)

  const handleLanguageSelect = (selectedLanguage: Language) => {
    setLanguage(selectedLanguage)
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant={variant}
          size={size}
          className={cn('gap-2', className)}
          aria-label={t('language.switch')}
        >
          {showFlag && currentLanguage && (
            <span className="text-xl" role="img" aria-label={currentLanguage.name}>
              {currentLanguage.flag}
            </span>
          )}
          {showText && (
            <span className="hidden sm:inline">
              {currentLanguage?.nativeName || currentLanguage?.name}
            </span>
          )}
          <ChevronDown className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        {SUPPORTED_LANGUAGES.map((lang) => (
          <DropdownMenuItem
            key={lang.code}
            onClick={() => handleLanguageSelect(lang.code)}
            className={cn(
              'cursor-pointer gap-3',
              language === lang.code && 'bg-accent'
            )}
          >
            <span className="text-sm" role="img" aria-label={lang.name}>
              {lang.flag}
            </span>
            <div className="flex flex-col">
              <span className="font-medium">{lang.nativeName}</span>
              <span className="text-xs text-muted-foreground">{lang.name}</span>
            </div>
            {language === lang.code && (
              <div className="ml-auto">
                <div className="h-2 w-2 rounded-full bg-primary" />
              </div>
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

// 紧凑版本的语言切换器，只显示图标
export function LanguageToggle({ className }: { className?: string }) {
  const { language, setLanguage } = useTranslation()

  const handleToggle = () => {
    // 在中文和英文之间快速切换
    const newLanguage = language === 'zh' ? 'en' : 'zh'
    setLanguage(newLanguage)
  }

  const currentLanguage = SUPPORTED_LANGUAGES.find(lang => lang.code === language)

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={handleToggle}
      className={className}
      aria-label="Toggle language"
      title={currentLanguage ? `${currentLanguage.nativeName} (${currentLanguage.name})` : 'Language'}
    >
      <Globe className="h-4 w-4" />
      {currentLanguage && (
        <span className="absolute -top-1 -right-1 text-xs" role="img">
          {currentLanguage.flag}
        </span>
      )}
    </Button>
  )
}

// 简单的语言选择器，用于设置页面
export function SimpleLanguageSelector({ className }: { className?: string }) {
  const { language, setLanguage, t } = useTranslation()

  return (
    <div className={cn('space-y-2', className)}>
      <label className="text-sm font-medium">
        {t('settings.language')}
      </label>
      <div className="flex gap-2">
        {SUPPORTED_LANGUAGES.map((lang) => (
          <Button
            key={lang.code}
            variant={language === lang.code ? 'default' : 'outline'}
            size="sm"
            onClick={() => setLanguage(lang.code)}
            className="gap-2"
          >
            <span role="img" aria-label={lang.name}>
              {lang.flag}
            </span>
            <span>{lang.nativeName}</span>
          </Button>
        ))}
      </div>
    </div>
  )
}