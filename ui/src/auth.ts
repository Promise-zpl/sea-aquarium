import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import { authConfig } from "./auth.config"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"

// 定义简单的验证规则
const LoginSchema = z.object({
  username: z
    .string()
    .min(1, "用户名不能为空")
    .regex(/^[A-Za-z0-9_]+$/, "用户名仅支持字母、数字或下划线"),
  password: z.string().min(6, "密码至少6位"),
})

export const { auth, signIn, signOut, handlers } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      async authorize(credentials) {
        // 1. 验证数据格式
        const parsedCredentials = LoginSchema.safeParse(credentials)

        if (parsedCredentials.success) {
          const { username, password } = parsedCredentials.data
          
          // 2. 查找用户是否存在
          const user = await prisma.user.findUnique({
            where: { username },
          })

          // === 分支 A: 老用户登录 ===
          if (user) {
            // 比对密码
            const passwordsMatch = await bcrypt.compare(password, user.password)
            if (passwordsMatch) {
              return {
                id: user.id,
                name: user.username,
              }
            } else {
              // 密码错误
              return null 
            }
          }

          // === 分支 B: 新用户自动注册 ===
          // 既然没找到用户，就直接帮他注册一个
          console.log(`新用户 ${username} 自动注册中...`)
          const hashedPassword = await bcrypt.hash(password, 10)
          
          try {
            const newUser = await prisma.user.create({
              data: {
                username: username,
                password: hashedPassword,
              },
            })
            return {
              id: newUser.id,
              name: newUser.username,
            }
          } catch (error) {
            console.error("注册失败:", error)
            return null
          }
        }

        console.log("输入格式无效")
        return null
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async session({ session, token }) {
      if (token?.sub && session.user) {
        session.user.id = token.sub
      }
      if (token?.name && session.user) {
        session.user.name = token.name
      }
      return session
    },
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id
        token.name = user.name
      }
      return token
    }
  }
})
