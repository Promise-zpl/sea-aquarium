import { prisma } from "./prisma"
import bcrypt from "bcryptjs"
import { z } from "zod"

// 定义注册数据的验证规则
const RegisterSchema = z.object({
  username: z.string().min(3, "用户名至少3个字符"),
  password: z.string().min(6, "密码至少6个字符"),
})

export async function registerUser(formData: FormData) {
  // 1. 验证输入数据
  const username = formData.get("username") as string
  const password = formData.get("password") as string
  
  const validatedFields = RegisterSchema.safeParse({ username, password })
  
  if (!validatedFields.success) {
    return { error: "用户名或密码格式不正确" }
  }

  // 2. 检查用户名是否已存在
  const existingUser = await prisma.user.findUnique({
    where: { username },
  })

  if (existingUser) {
    return { error: "该用户名已被注册" }
  }

  // 3. 密码加密 (Hash)
  const hashedPassword = await bcrypt.hash(password, 10)

  // 4. 写入数据库
  try {
    await prisma.user.create({
      data: {
        username,
        password: hashedPassword,
      },
    })
    return { success: true }
  } catch (e) {
    return { error: "注册失败，请稍后重试" }
  }
}

// 登录时验证密码用
export async function getUserFromDb(username: string) {
  return await prisma.user.findUnique({
    where: { username }
  })
}