import type { NextAuthConfig } from "next-auth"

export const authConfig = {
  pages: {
    signIn: '/login',
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user
      
      // 定义哪些页面是必须登录才能看的（黑名单）
      const isProtectedRoute = 
        nextUrl.pathname.startsWith('/chat') ||
        nextUrl.pathname.startsWith('/providers') ||
        nextUrl.pathname.startsWith('/settings') ||
        nextUrl.pathname.startsWith('/text-to-image') ||
        nextUrl.pathname.startsWith('/image-to-image') ||
        nextUrl.pathname.startsWith('/text-to-video') ||
        nextUrl.pathname.startsWith('/image-to-video')

      const isOnLoginPage = nextUrl.pathname.startsWith('/login')

      // 1. 如果访问受保护页面，没登录就拦截
      if (isProtectedRoute) {
        if (isLoggedIn) return true
        return false // 跳转去登录
      } 
      
      // 2. 如果已登录还去访问登录页，踢回聊天页
      else if (isLoggedIn && isOnLoginPage) {
        return Response.redirect(new URL('/chat', nextUrl))
      }

      // 3. 其他页面（包括首页 '/'）全部放行
      return true
    },
    async session({ session, token }) {
      if (token.sub && session.user) {
        session.user.id = token.sub
      }
      return session
    },
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id
      }
      return token
    }
  },
  providers: [], 
} satisfies NextAuthConfig