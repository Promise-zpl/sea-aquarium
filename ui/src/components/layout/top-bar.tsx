'use client'

import Link from 'next/link'
import { useSession, signOut } from "next-auth/react"
import { 
  Menu, 
  Search, 
  Brain, 
  User, 
  Settings, 
  LogOut, 
  Copy, 
  Users, 
  Zap, 
  ChevronRight 
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { useToast } from "@/components/ui/use-toast"

interface TopBarProps {
  onSidebarToggle: () => void
  isSidebarOpen: boolean
}

export function TopBar({ onSidebarToggle, isSidebarOpen }: TopBarProps) {
  const { data: session } = useSession()
  const { toast } = useToast()
  
  const displayName = session?.user?.name || 'Guest'
  // const initial = displayName.charAt(0).toUpperCase() // 使用 AvatarFallback 自动处理，不再需要手动计算
  const userId = session?.user?.id || '2014303680312119298' // 模拟 ID

  // 复制 UID 功能
  const handleCopyUid = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    navigator.clipboard.writeText(userId)
    toast({
      title: "复制成功",
      description: "用户 ID 已复制到剪贴板",
    })
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 h-16">
      <div className="flex h-full items-center px-4 gap-4">
        
        {/* Left: Toggle & Logo */}
        <div className="flex items-center gap-4 min-w-[200px]">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={onSidebarToggle}
            className="text-muted-foreground hover:text-primary"
          >
            <Menu className="h-5 w-5" />
          </Button>

          <Link href="/" className="flex items-center gap-2 group">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center shadow-sm transition-transform group-hover:scale-105">
              <Brain className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-bold text-lg tracking-tight text-foreground hidden sm:inline-block">
              Sea Aquarium
            </span>
          </Link>
        </div>

        {/* Center: Search Bar */}
        <div className="flex-1 flex justify-center max-w-2xl mx-auto">
          <div className="relative w-full max-w-lg hidden md:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="搜索工作流、模型、AI应用、作者..." 
              className="pl-9 h-10 bg-secondary/50 border-transparent focus:bg-background focus:border-primary/50 transition-all rounded-full"
            />
          </div>
        </div>

        {/* Right: User Menu (LibLib Style) */}
        <div className="flex items-center justify-end min-w-[100px]">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-10 w-10 rounded-full p-0 overflow-hidden border border-border/50 shadow-sm hover:ring-2 hover:ring-primary/20 transition-all cursor-pointer">
                <Avatar className="h-full w-full">
                  <AvatarImage src={session?.user?.image || ''} alt={displayName} />
                  <AvatarFallback className="bg-primary text-primary-foreground">
                    {displayName[0]?.toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            
            <DropdownMenuContent className="w-72 p-2" align="end" forceMount>
              
              {/* 1. 头部信息区 */}
              <div className="flex items-center gap-3 p-2 mb-1">
                <Avatar className="h-12 w-12 border">
                  <AvatarImage src={session?.user?.image || ''} />
                  <AvatarFallback className="bg-primary text-primary-foreground text-lg">
                     {displayName[0]?.toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col gap-0.5 overflow-hidden">
                  <span className="font-semibold text-base truncate">{displayName}</span>
                  <div 
                    className="flex items-center gap-1 text-xs text-muted-foreground cursor-pointer hover:text-primary transition-colors group"
                    onClick={handleCopyUid}
                    title="点击复制 UID"
                  >
                    <span className="truncate max-w-[120px]">ID: {userId}</span>
                    <Copy className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </div>
                <div className="ml-auto">
                   <Link href="/profile" className="text-xs text-muted-foreground hover:text-primary flex items-center">
                     个人主页 <ChevronRight className="h-3 w-3 ml-0.5" />
                   </Link>
                </div>
              </div>

              {/* 2. 积分卡片 (Sea Aquarium 蓝白风) */}
              <div className="bg-blue-50/50 dark:bg-blue-900/10 rounded-lg p-3 mb-2 border border-blue-100 dark:border-blue-900/30">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                    <Zap className="h-3 w-3 text-orange-400 fill-orange-400" /> 
                    积分余额
                  </span>
                  <Button variant="ghost" size="sm" className="h-6 text-xs text-primary hover:text-primary/80 px-2 -mr-2">
                    充值
                  </Button>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-bold text-foreground">0</span>
                  <span className="text-xs text-muted-foreground">点</span>
                </div>
              </div>

              <DropdownMenuSeparator />

              {/* 3. 导航菜单 */}
              <div className="py-1 space-y-1">
                <DropdownMenuItem asChild>
                  <Link href="/profile" className="cursor-pointer w-full flex items-center gap-2 py-2.5">
                    <User className="h-4 w-4 mr-1 text-muted-foreground" />
                    <span>个人中心</span>
                  </Link>
                </DropdownMenuItem>
                
                <DropdownMenuItem asChild>
                  <Link href="/team" className="cursor-pointer w-full flex items-center gap-2 py-2.5">
                    <Users className="h-4 w-4 mr-1 text-muted-foreground" />
                    <span>团队中心</span>
                  </Link>
                </DropdownMenuItem>
                
                <DropdownMenuItem asChild>
                  <Link href="/profile/edit" className="cursor-pointer w-full flex items-center gap-2 py-2.5">
                    <Settings className="h-4 w-4 mr-1 text-muted-foreground" />
                    <span>账号设置</span>
                  </Link>
                </DropdownMenuItem>
              </div>

              <DropdownMenuSeparator />

              {/* 4. 退出登录 */}
              <DropdownMenuItem 
                className="cursor-pointer text-red-600 focus:text-red-600 focus:bg-red-50 dark:focus:bg-red-950/30 py-2.5"
                onSelect={(event) => {
                    event.preventDefault()
                    signOut({ callbackUrl: '/login', redirect: true })
                }}
              >
                <LogOut className="h-4 w-4 mr-3" />
                <span>退出登录</span>
              </DropdownMenuItem>

            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}