'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { LanguageSelector } from '@/components/ui/language-selector'
import { useTranslation } from '@/hooks/useI18n'
import { Brain } from 'lucide-react'

export function Navigation() {
  const pathname = usePathname()
  const { t } = useTranslation()

  // 根据当前页面动态生成导航项
  const getNavigationItems = () => {
    // 根据当前页面添加相应的导航项
    if (pathname === '/chat') {
      return [
        { name: t('nav.providers'), href: '/providers' }
      ]
    } else if (pathname === '/text-to-image') {
      return [
        { name: t('nav.chat'), href: '/chat' },
        { name: t('nav.imageToImage'), href: '/image-to-image' },
        { name: t('nav.textToVideo'), href: '/text-to-video' },
        { name: t('nav.imageToVideo'), href: '/image-to-video' }
      ]
    } else if (pathname === '/image-to-image') {
      return [
        { name: t('nav.chat'), href: '/chat' },
        { name: t('nav.textToImage'), href: '/text-to-image' },
        { name: t('nav.textToVideo'), href: '/text-to-video' },
        { name: t('nav.imageToVideo'), href: '/image-to-video' }
      ]
    } else if (pathname === '/text-to-video') {
      return [
        { name: t('nav.chat'), href: '/chat' },
        { name: t('nav.textToImage'), href: '/text-to-image' },
        { name: t('nav.imageToImage'), href: '/image-to-image' },
        { name: t('nav.imageToVideo'), href: '/image-to-video' }
      ]
    } else if (pathname === '/image-to-video') {
      return [
        { name: t('nav.chat'), href: '/chat' },
        { name: t('nav.textToImage'), href: '/text-to-image' },
        { name: t('nav.imageToImage'), href: '/image-to-image' },
        { name: t('nav.textToVideo'), href: '/text-to-video' }
      ]
    } else if (pathname === '/providers') {
      // 提供商设置页面只显示聊天导航
      return [
        { name: t('nav.chat'), href: '/chat' }
      ]
    } else {
      // 默认导航（首页、设置页面等）
      return [
        { name: t('nav.chat'), href: '/chat' },
        { name: t('nav.providers'), href: '/providers' }
      ]
    }
  }

  const navigation = getNavigationItems()

  return (
    <nav className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center space-x-8">
            <Link href="/" className="flex items-center space-x-2 hover:opacity-80 transition-opacity group">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center shadow-sm">
                <Brain className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="font-semibold text-foreground">
                {t('nav.aiPlayground')}
              </span>
            </Link>

            <div className="flex space-x-6">
              {navigation.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    "text-sm font-medium transition-colors hover:text-primary",
                    pathname === item.href
                      ? "text-primary"
                      : "text-muted-foreground"
                  )}
                >
                  {item.name}
                </Link>
              ))}
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <LanguageSelector
              variant="ghost"
              size="default"
              showText={false}
              className="h-10 w-10 p-0"
            />
          </div>
        </div>
      </div>
    </nav>
  )
}