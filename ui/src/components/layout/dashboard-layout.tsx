'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { TopBar } from './top-bar'   // 👈 引用同目录下的 TopBar
import { SideBar } from './side-bar' // 👈 引用同目录下的 SideBar (绝对不会引到 chat/sidebar)
import { cn } from '@/lib/utils'

const prefetchRoutes = [
  '/',
  '/chat',
  '/assets',
  '/text-to-image',
  '/image-to-image',
  '/text-to-video',
  '/image-to-video'
]

export function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()

  // 1. 管理侧边栏状态 (默认展开)
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)

  useEffect(() => {
    prefetchRoutes.forEach((href) => {
      router.prefetch(href)
    })
  }, [router])

  // 2. 切换函数
  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen)

  return (
    <div className="min-h-screen bg-background flex flex-col">
      
      {/* A. 顶栏 (固定在顶部) */}
      <TopBar 
        onSidebarToggle={toggleSidebar} 
        isSidebarOpen={isSidebarOpen} 
      />

      <div className="flex flex-1 overflow-hidden">
        
        {/* B. 侧边栏 (固定在左侧) */}
        <SideBar isOpen={isSidebarOpen} />

        {/* C. 主内容区域 (根据侧边栏宽度动态调整左边距) */}
        <main 
          className={cn(
            "flex-1 overflow-auto transition-all duration-300 ease-in-out p-6",
            // 这里是为了给 Fixed 的 Sidebar 腾出位置
            // 如果 Sidebar 是 fixed 定位，这里需要 margin-left
            // 根据之前的 SideBar 代码，它是 fixed 的
            isSidebarOpen ? "ml-64" : "ml-16"
          )}
        >
          <div className="mx-auto max-w-7xl h-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
