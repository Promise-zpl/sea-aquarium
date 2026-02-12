'use client'

import './globals.css'
import '@/lib/global-polyfill'
import { StorageSyncProvider } from '@/components/storage-sync-provider'
import { ProvidersProvider } from '@/contexts/providers-context'
import { I18nProvider, useI18n } from '@/contexts/i18n-context'
import { Toaster } from '@/components/ui/toaster'
import { ConfirmProvider } from '@/hooks/use-confirm'
import { MobileBottomNav } from '@/components/navigation/mobile-bottom-nav'
import { useEffect } from 'react'
import NProgress from 'nprogress'
import { initializeAppWithMigration } from '@/lib/migration/data-migration'
import { SessionProvider } from "next-auth/react"
// 👇 1. 新增引用
import { usePathname } from 'next/navigation' 
import { doneNavigationProgress, startNavigationProgress } from '@/lib/nprogress'
import { DashboardLayout } from "@/components/layout/dashboard-layout"

interface RootLayoutClientProps {
  children: React.ReactNode
  session: any
}

function RootLayoutContent({ children }: { children: React.ReactNode }) {
  const { language } = useI18n()
  
  // 👇 2. 获取当前路径，判断是否需要显示侧边栏
  const pathname = usePathname()
  const isLoginPage = pathname === '/login'

  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  useEffect(() => {
    NProgress.configure({
      showSpinner: false,
      minimum: 0.12,
      trickleSpeed: 180
    })
  }, [])

  useEffect(() => {
    const handleLinkClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return

      const target = event.target as HTMLElement | null
      const anchor = target?.closest('a')
      if (!anchor) return

      const href = anchor.getAttribute('href')
      if (!href || href.startsWith('#')) return
      if (anchor.getAttribute('target') === '_blank') return
      if (anchor.hasAttribute('download')) return

      const url = new URL(href, window.location.href)
      if (url.origin !== window.location.origin) return

      const nextPath = `${url.pathname}${url.search}`
      const currentPath = `${window.location.pathname}${window.location.search}`
      if (nextPath === currentPath) return

      startNavigationProgress()
    }

    document.addEventListener('click', handleLinkClick, true)
    return () => document.removeEventListener('click', handleLinkClick, true)
  }, [])

  useEffect(() => {
    doneNavigationProgress()
  }, [pathname])

  useEffect(() => {
    initializeAppWithMigration().catch(error => {
      console.error('Failed to initialize application:', error)
    })
  }, [])

  return (
    <body className="min-h-screen bg-background font-sans antialiased pb-16 md:pb-0">
      <StorageSyncProvider>
        <ProvidersProvider>
          <ConfirmProvider>
            
            {/* 👇 3. 核心修改：如果是登录页，直接渲染；否则套上 DashboardLayout */}
            {isLoginPage ? (
              children
            ) : (
              <DashboardLayout>
                {children}
              </DashboardLayout>
            )}

            {/* 👇 4. 移动端底栏：建议只在非登录页显示，或者保留原状 */}
            {!isLoginPage && <MobileBottomNav />}
            
            <Toaster />
          </ConfirmProvider>
        </ProvidersProvider>
      </StorageSyncProvider>
    </body>
  )
}

export default function RootLayoutClient({
  children,
  session
}: RootLayoutClientProps) {
  return (
    <SessionProvider session={session}>
      <I18nProvider>
        <RootLayoutContent>{children}</RootLayoutContent>
      </I18nProvider>
    </SessionProvider>
  )
}
