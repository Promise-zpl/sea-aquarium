'use client'

import { handleSignOut } from "@/app/actions"
import { Button } from "@/components/ui/button"
import { LogOut } from "lucide-react"
import { useI18n } from '@/contexts/i18n-context' // 👈 1. 引入多语言上下文

export function SignOutButton() {
  // 👇 2. 获取当前语言代码 (例如 'en', 'zh', 'zh-CN')
  const { language } = useI18n()
  
  // 👇 3. 简单的判断逻辑：只要是以 'zh' 开头（zh, zh-CN, zh-TW）都显示中文，否则显示英文
  const isChinese = language?.startsWith('zh')
  const buttonText = isChinese ? '退出登录' : 'Sign Out'

  return (
    <form action={handleSignOut} className="w-full">
      <Button 
        variant="ghost" 
        className="w-full justify-start gap-2 text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
        type="submit"
      >
        <LogOut className="h-4 w-4" />
        {/* 👇 4. 使用动态文字 */}
        <span>{buttonText}</span>
      </Button>
    </form>
  )
}