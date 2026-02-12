'use client'

import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Brain, Eye, EyeOff, Loader2 } from 'lucide-react'
import { authenticate } from '@/app/actions'
import { toast } from '@/hooks/use-toast'

export function LoginForm() {
  const [isLoading, setIsLoading] = React.useState(false)
  const [showPassword, setShowPassword] = React.useState(false)
  const [username, setUsername] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [confirmPassword, setConfirmPassword] = React.useState('')
  const [isCheckingUsername, setIsCheckingUsername] = React.useState(false)
  const [usernameExists, setUsernameExists] = React.useState<boolean | null>(null)
  const [usernameError, setUsernameError] = React.useState('')

  const usernamePattern = /^[A-Za-z0-9_]+$/

  React.useEffect(() => {
    if (!username) {
      setUsernameExists(null)
      setUsernameError('')
      return
    }

    if (!usernamePattern.test(username)) {
      setUsernameExists(null)
      setUsernameError('用户名仅支持字母、数字或下划线')
      return
    }

    const controller = new AbortController()
    const timeout = setTimeout(async () => {
      try {
        setIsCheckingUsername(true)
        const response = await fetch(`/api/auth/check-username?username=${encodeURIComponent(username)}`, {
          method: 'GET',
          signal: controller.signal
        })
        if (!response.ok) return
        const result = await response.json()
        setUsernameExists(!!result.exists)
        setUsernameError('')
      } catch (error) {
        if ((error as any)?.name === 'AbortError') return
      } finally {
        setIsCheckingUsername(false)
      }
    }, 400)

    return () => {
      controller.abort()
      clearTimeout(timeout)
    }
  }, [username])

  React.useEffect(() => {
    if (usernameExists) {
      setConfirmPassword('')
    }
  }, [usernameExists])

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsLoading(true)

    const formData = new FormData(event.currentTarget)

    if (!usernamePattern.test(username)) {
      toast({
        title: "登录失败",
        description: '用户名仅支持字母、数字或下划线',
        variant: "destructive"
      })
      setIsLoading(false)
      return
    }

    if (password.length < 6) {
      toast({
        title: "登录失败",
        description: '密码至少 6 位',
        variant: "destructive"
      })
      setIsLoading(false)
      return
    }

    if (usernameExists === false) {
      if (!confirmPassword) {
        toast({
          title: "登录失败",
          description: '请确认密码以完成注册',
          variant: "destructive"
        })
        setIsLoading(false)
        return
      }

      if (confirmPassword !== password) {
        toast({
          title: "登录失败",
          description: '两次密码不一致',
          variant: "destructive"
        })
        setIsLoading(false)
        return
      }
    }

    if (usernameExists === true && confirmPassword) {
      toast({
        title: "登录失败",
        description: '该用户名已存在，请直接登录或更换用户名',
        variant: "destructive"
      })
      setIsLoading(false)
      return
    }
    
    try {
      // 调用刚才改过的 action
      const result = await authenticate(undefined, formData)

      if (result?.error) {
        // 登录失败：显示错误提示
        toast({ 
          title: "登录失败", 
          description: result.error, 
          variant: "destructive" 
        })
        setIsLoading(false)
      } else if (result?.success) {
        // ✅ 登录成功：使用 window.location.href 强制刷新跳转！
        // 这就像按了 F5 一样，彻底清除上一个用户的缓存
        window.location.href = '/chat'
      }
    } catch (error) {
      toast({ 
        title: "系统错误", 
        description: "请稍后重试", 
        variant: "destructive" 
      })
      setIsLoading(false)
    }
  }

  return (
    <div className="w-full max-w-[400px] px-8 py-10 bg-white/50 dark:bg-zinc-900/50 backdrop-blur-sm rounded-2xl md:shadow-none md:border-none">
      
      {/* 1. Logo 区域 - 模仿 DeepSeek 顶部布局 */}
      <div className="flex flex-col items-center justify-center mb-10 space-y-3">
        <div className="flex items-center gap-2">
          {/* Logo 图标 */}
          <div className="bg-blue-600 p-1.5 rounded-lg">
            <Brain className="w-6 h-6 text-white" />
          </div>
          {/* Logo 文字 */}
          <span className="text-2xl font-bold tracking-tight text-blue-600 dark:text-blue-400">
            Sea Aquarium
          </span>
        </div>
      </div>

      {/* 2. 表单区域 */}
      <form onSubmit={onSubmit} className="space-y-6">
        
        {/* 用户名输入框 - 胶囊样式 */}
        <div className="space-y-1">
          <Input 
            id="username" 
            name="username" 
            placeholder="请输入用户名" 
            className="h-12 rounded-full px-6 bg-white dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 focus-visible:ring-blue-500 text-base shadow-sm"
            required 
            value={username}
            onChange={(event) => setUsername(event.target.value.trim())}
          />
          <div className="flex items-center justify-between text-[11px] text-muted-foreground px-2">
            <span>{usernameError || '仅支持字母/数字/下划线'}</span>
            <span>
              {isCheckingUsername && '检测中...'}
              {!isCheckingUsername && usernameExists === true && '该用户名已存在'}
              {!isCheckingUsername && usernameExists === false && '新用户将自动注册'}
            </span>
          </div>
        </div>

        {/* 密码输入框 - 胶囊样式 + 眼睛图标 */}
        <div className="relative space-y-1">
          <Input 
            id="password" 
            name="password" 
            type={showPassword ? "text" : "password"} 
            placeholder="请输入密码" 
            className="h-12 rounded-full px-6 pr-12 bg-white dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 focus-visible:ring-blue-500 text-base shadow-sm"
            required 
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-4 top-3 text-muted-foreground hover:text-foreground transition-colors"
          >
            {showPassword ? (
              <EyeOff className="h-5 w-5" />
            ) : (
              <Eye className="h-5 w-5" />
            )}
          </button>
          <div className="text-[11px] text-muted-foreground px-2">密码至少 6 位</div>
        </div>

        {usernameExists === false && (
          <div className="relative space-y-1">
            <Input
              id="confirmPassword"
              name="confirmPassword"
              type={showPassword ? "text" : "password"}
              placeholder="请再次输入密码"
              className="h-12 rounded-full px-6 pr-12 bg-white dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 focus-visible:ring-blue-500 text-base shadow-sm"
              required
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
          </div>
        )}

        {/* 提示文案 - 替代了忘记密码/注册 */}
        <div className="text-center">
          <p className="text-xs text-muted-foreground bg-zinc-100 dark:bg-zinc-800/50 py-2 px-4 rounded-full inline-block">
            如果是新用户，输入后会自动注册
          </p>
        </div>

        {/* 登录按钮 - DeepSeek 风格大蓝按钮 */}
        <Button 
          className="w-full h-12 rounded-full text-base font-medium bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-500/20 transition-all active:scale-[0.98]" 
          type="submit" 
          disabled={isLoading}
        >
          {isLoading && <Loader2 className="mr-2 h-5 w-5 animate-spin" />}
          登 录
        </Button>

        {/* 底部协议勾选 (UI 装饰) */}
        <div className="flex items-start justify-center gap-2 pt-4">
            <input 
                type="checkbox" 
                id="terms" 
                className="mt-1 h-3 w-3 rounded-full border-gray-300 text-blue-600 focus:ring-blue-600" 
                defaultChecked
            />
            <label htmlFor="terms" className="text-xs text-muted-foreground leading-tight">
                我已阅读并同意 <span className="text-blue-600 cursor-pointer">用户协议</span> 与 <span className="text-blue-600 cursor-pointer">隐私政策</span>
            </label>
        </div>

      </form>
    </div>
  )
}
