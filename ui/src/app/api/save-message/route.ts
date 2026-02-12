import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"

export async function POST(req: Request) {
  const session = await auth()
  if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 })

  const json = await req.json()
  
  // 安全检查：确保会话属于当前用户
  const chat = await prisma.chat.findUnique({
    where: { id: json.sessionId, userId: session.user.id }
  })
  
  if (!chat) return new NextResponse("Chat not found", { status: 404 })

  // 存入消息
  const message = await prisma.message.create({
    data: {
      chatId: json.sessionId,
      role: json.role,
      content: typeof json.content === 'string' 
        ? json.content 
        : JSON.stringify(json.content), // 支持多模态消息存为字符串
    }
  })

  return NextResponse.json(message)
}