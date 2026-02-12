import { auth } from "@/auth"
import type { Metadata } from 'next'
import RootLayoutClient from './layout-client'
// 👇 1. 引入 Toaster 组件
import { Toaster } from "@/components/ui/toaster"

export const metadata: Metadata = {
  title: 'Sea Aquarium',
  description: 'Enterprise-grade Private Deployment AI Studio Platform',
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()

  return (
    <html lang="en">
      <RootLayoutClient session={session}>
        {children}
        {/* 👇 2. 将 Toaster 放在这里，children 的后面 */}
        <Toaster />
      </RootLayoutClient>
    </html>
  )
}