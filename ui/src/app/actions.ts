'use server'

import { signOut, signIn } from "@/auth"
import { AuthError } from "next-auth"

// 处理登出
export async function handleSignOut() {
  await signOut({ redirectTo: "/login" })
}

// 👇 修改了这里：增加了返回值，禁用了自动跳转
export async function authenticate(
  prevState: any,
  formData: FormData,
) {
  try {
    // redirect: false 代表“不要自动跳页面，告诉我结果就行”
    await signIn('credentials', {
      ...Object.fromEntries(formData),
      redirect: false, 
    })
    
    // 如果没有报错，说明登录成功
    return { success: true }
    
  } catch (error) {
    if (error instanceof AuthError) {
      switch (error.type) {
        case 'CredentialsSignin':
          return { error: '账号或密码错误' }
        default:
          return { error: '登录失败，请重试' }
      }
    }
    throw error
  }
}