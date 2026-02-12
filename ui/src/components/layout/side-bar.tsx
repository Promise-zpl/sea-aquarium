'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { startNavigationProgress } from '@/lib/nprogress'
import { cn } from '@/lib/utils'
import {
  Home, 
  Sparkles, 
  Package, 
  User, 
  Users, 
  Upload, 
  Zap, 
  ChevronDown,
  Image as ImageIcon,
  Video,
  Wand2,
  Film,
  MessageSquare
} from 'lucide-react'
// 👇 1. 引入 Tooltip 组件 (解决普通图标遮挡)
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
// 👇 2. 引入 DropdownMenu 组件 (解决“创作”菜单遮挡)
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

const createSubItems = [
  { name: '文本生图', icon: ImageIcon, href: '/text-to-image' },
  { name: '图像转图', icon: Wand2, href: '/image-to-image' },
  { name: '文本生视', icon: Video, href: '/text-to-video' },
  { name: '图生视频', icon: Film, href: '/image-to-video' },
]

const manageItems = [
  { name: '个人中心', icon: User, href: '/profile' },
  { name: '团队中心', icon: Users, href: '/team' },
  { name: '发布', icon: Upload, href: '/publish' },
  { name: 'API', icon: Zap, href: '/api' },
]

const prefetchRoutes = [
  '/',
  '/chat',
  '/assets',
  ...createSubItems.map((item) => item.href),
  ...manageItems.map((item) => item.href)
]

interface SideBarProps {
  isOpen: boolean
}

export function SideBar({ isOpen }: SideBarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [isCreateOpen, setIsCreateOpen] = useState(true)

  const isActive = (href: string) => pathname === href || pathname.startsWith(href)

  useEffect(() => {
    prefetchRoutes.forEach((href) => {
      router.prefetch(href)
    })
  }, [router])


  return (
    <TooltipProvider delayDuration={0}>
      <aside 
        className={cn(
          "fixed left-0 top-16 z-40 h-[calc(100vh-64px)] border-r bg-background transition-all duration-300 ease-in-out flex flex-col",
          isOpen ? "w-64" : "w-16"
        )}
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
        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-6 scrollbar-none">
          
          {/* 1. 上半部分：生产区 */}
          <div className="space-y-1">
            <NavItem 
              icon={Home} 
              name="首页" 
              href="/" 
              isOpen={isOpen} 
              active={pathname === '/'} 
            />

            <NavItem 
              icon={MessageSquare} 
              name="AI 聊天" 
              href="/chat" 
              isOpen={isOpen} 
              active={isActive('/chat')} 
            />

            {/* --- 创作菜单 (特殊处理) --- */}
            {isOpen ? (
              // A. 展开状态：保持手风琴效果
              <div className="pt-2">
                <button
                  onClick={() => setIsCreateOpen(!isCreateOpen)}
                  className={cn(
                    "w-full flex items-center justify-between px-3 py-2 rounded-md transition-colors group text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <Sparkles className="h-5 w-5 shrink-0" />
                    <span className="font-medium text-sm">创作</span>
                  </div>
                  <ChevronDown 
                    className={cn("h-4 w-4 transition-transform", !isCreateOpen && "-rotate-90")} 
                  />
                </button>

                <div className={cn(
                  "overflow-hidden transition-all duration-300 space-y-0.5 mt-1",
                  isCreateOpen ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
                )}>
                  {createSubItems.map((subItem) => (
                    <Link
                      key={subItem.href}
                      href={subItem.href}
                      prefetch
                      onMouseEnter={() => router.prefetch(subItem.href)}
                      onFocus={() => router.prefetch(subItem.href)}
                      onClick={() => startNavigationProgress()}
                      className={cn(
                        "flex items-center gap-3 px-3 py-2 rounded-md transition-colors pl-11 text-sm",
                        isActive(subItem.href)
                          ? "bg-primary/10 text-primary font-medium" 
                          : "text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
                      )}
                    >
                      <span>{subItem.name}</span>
                    </Link>
                  ))}
                </div>
              </div>
            ) : (
              // B. 收起状态：使用 DropdownMenu (自带 Portal，彻底解决遮挡)
              <div className="pt-2 flex justify-center">
                <DropdownMenu>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <DropdownMenuTrigger asChild>
                        <button
                          className={cn(
                            "flex items-center justify-center h-10 w-10 rounded-md transition-colors outline-none",
                            isActive('/text-to-image') || isActive('/image-to-image') // 只要有一个子项激活，主图标就高亮
                              ? "bg-primary/10 text-primary"
                              : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                          )}
                        >
                          <Sparkles className="h-5 w-5" />
                        </button>
                      </DropdownMenuTrigger>
                    </TooltipTrigger>
                    <TooltipContent side="right" sideOffset={10} className="z-[100] bg-zinc-900 text-white border-none">
                      创作
                      <div className="absolute left-[-4px] top-1/2 -translate-y-1/2 w-2 h-2 bg-zinc-900 rotate-45" />
                    </TooltipContent>
                  </Tooltip>

                  <DropdownMenuContent side="right" sideOffset={10} align="start" className="w-48 z-[100]">
                    <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground border-b mb-1">
                      创作功能
                    </div>
                    {createSubItems.map((subItem) => (
                      <DropdownMenuItem key={subItem.href} asChild>
                        <Link
                          href={subItem.href}
                          prefetch
                          onMouseEnter={() => router.prefetch(subItem.href)}
                          onFocus={() => router.prefetch(subItem.href)}
                          onClick={() => startNavigationProgress()}
                          className="cursor-pointer flex items-center gap-2"
                        >
                          <subItem.icon className="h-4 w-4" />
                          <span>{subItem.name}</span>
                        </Link>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            )}

            <div className="pt-2">
              <NavItem 
                icon={Package} 
                name="资产库" 
                href="/assets" 
                isOpen={isOpen} 
                active={isActive('/assets')} 
              />
            </div>
          </div>

          <div className="h-[1px] bg-border/60 mx-2" />

          {/* 2. 下半部分：管理区 */}
          <div className="space-y-1">
            {manageItems.map((item) => (
              <NavItem 
                key={item.href}
                icon={item.icon} 
                name={item.name} 
                href={item.href} 
                isOpen={isOpen} 
                active={isActive(item.href)} 
              />
            ))}
          </div>
        </div>
      </aside>
    </TooltipProvider>
  )
}

// 辅助组件：单个导航项 + Tooltip (解决遮挡)
function NavItem({ 
  icon: Icon, 
  name, 
  href, 
  isOpen, 
  active
}: { 
  icon: any, 
  name: string, 
  href: string, 
  isOpen: boolean, 
  active: boolean
}) {
  const router = useRouter()
  // 如果是展开状态，直接显示普通链接
  if (isOpen) {
    return (
      <Link
        href={href}
        prefetch
        onMouseEnter={() => router.prefetch(href)}
        onFocus={() => router.prefetch(href)}
        onClick={() => startNavigationProgress()}
        className={cn(
          "flex items-center gap-3 px-3 py-2.5 rounded-md transition-all duration-200",
          active 
            ? "bg-primary/10 text-primary font-medium" 
            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
        )}
      >
        <Icon className={cn("h-5 w-5 shrink-0 transition-colors", active && "text-primary")} />
        <span className="text-sm truncate">{name}</span>
      </Link>
    )
  }

  // 如果是收起状态，使用 Tooltip 包裹
  return (
    <div className="flex justify-center">
      <Tooltip>
        <TooltipTrigger asChild>
          <Link
            href={href}
            prefetch
            onMouseEnter={() => router.prefetch(href)}
            onFocus={() => router.prefetch(href)}
            onClick={() => startNavigationProgress()}
            className={cn(
              "flex items-center justify-center h-10 w-10 rounded-md transition-all duration-200 relative",
              active 
                ? "bg-primary/10 text-primary" 
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
            )}
          >
            <Icon className={cn("h-5 w-5 shrink-0 transition-colors", active && "text-primary")} />
            
            {/* 选中指示条 */}
            {active && (
              <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-primary rounded-r-full" />
            )}
          </Link>
        </TooltipTrigger>
        
        {/* Tooltip Content: 使用 Portal (z-[100]) 穿透遮挡 */}
        <TooltipContent 
          side="right" 
          sideOffset={10} 
          className="z-[100] bg-zinc-900 text-white border-none shadow-xl text-xs px-3 py-1.5"
        >
          <p>{name}</p>
          <div className="absolute left-[-4px] top-1/2 -translate-y-1/2 w-2 h-2 bg-zinc-900 rotate-45" />
        </TooltipContent>
      </Tooltip>
    </div>
  )
}
