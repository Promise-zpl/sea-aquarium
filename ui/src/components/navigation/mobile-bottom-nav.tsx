'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { startNavigationProgress } from '@/lib/nprogress'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/hooks/useI18n'
import {
  MessageCircle,
  Image,
  Video,
  Settings,
  Home,
} from 'lucide-react'

const prefetchRoutes = [
  '/',
  '/chat',
  '/text-to-image',
  '/image-to-image',
  '/text-to-video',
  '/image-to-video',
  '/assets',
  '/settings'
]

export function MobileBottomNav() {
  const pathname = usePathname()
  const router = useRouter()
  const { t } = useTranslation()

  const navItems = [
    {
      name: t('nav.home') || '首页',
      href: '/',
      icon: Home,
    },
    {
      name: t('nav.chat'),
      href: '/chat',
      icon: MessageCircle,
    },
    {
      name: t('textToImage.title') || '文生图',
      href: '/text-to-image',
      icon: Image,
    },
    {
      name: t('textToVideo.title') || '文生视频',
      href: '/text-to-video',
      icon: Video,
    },
    {
      name: t('settings.title') || '设置',
      href: '/settings',
      icon: Settings,
    },
  ]

  useEffect(() => {
    prefetchRoutes.forEach((href) => {
      router.prefetch(href)
    })
  }, [router])

  // 只在移动端显示
  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-sm border-t border-border"
      onClickCapture={(event) => {
        const target = event.target as HTMLElement | null
        const anchor = target?.closest('a')
        if (!anchor) return

        const href = anchor.getAttribute('href')
        if (!href || href.startsWith('#')) return

        const url = new URL(href, window.location.href)
        if (url.origin !== window.location.origin) return

        const nextPath = `${url.pathname}${url.search}`
        const currentPath = `${window.location.pathname}${window.location.search}`
        if (nextPath === currentPath) return

        startNavigationProgress()
      }}
    >
      <div className="flex items-center justify-around h-16 px-2">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href || 
            (item.href !== '/' && pathname.startsWith(item.href))
          
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch
              onMouseEnter={() => router.prefetch(item.href)}
              onTouchStart={() => router.prefetch(item.href)}
              onClick={() => startNavigationProgress()}
              className={cn(
                "flex flex-col items-center justify-center flex-1 h-full min-w-0 px-2 transition-colors",
                isActive
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className={cn(
                "h-5 w-5 mb-1",
                isActive && "scale-110"
              )} />
              <span className="text-xs truncate w-full text-center">
                {item.name}
              </span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
