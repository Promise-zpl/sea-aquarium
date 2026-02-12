import NextAuth from "next-auth"
import { authConfig } from "./auth.config"

// 初始化 NextAuth，但只传入轻量级的配置
// 这样就不会在 Edge 环境中加载 Prisma 或 bcrypt 了
export default NextAuth(authConfig).auth

export const config = {
  // 匹配规则保持不变
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
}