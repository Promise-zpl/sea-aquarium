import { LoginForm } from '@/components/login-form'
import { Metadata } from 'next'

export const metadata: Metadata = {
  title: '登录 - Sea Aquarium',
}

export default function LoginPage() {
  return (
    // DeepSeek 风格背景通常很干净，这里用极淡的灰/白色
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-white dark:bg-zinc-950 p-4">
      
      {/* 这里可以放一个很淡的背景图，或者留白 */}
      
      <div className="w-full max-w-md animate-in fade-in zoom-in duration-500 flex justify-center">
        <LoginForm />
      </div>

      <div className="fixed bottom-6 text-center text-xs text-zinc-400">
        &copy; 2026 Sea Aquarium. All rights reserved.
      </div>
    </div>
  )
}