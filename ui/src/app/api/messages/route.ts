// ui/src/app/api/messages/route.ts
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"

// POST: 保存一条新消息
export async function POST(req: Request) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 })
    }

    const json = await req.json()
    const { sessionId, role, content, metadata } = json

    // 写入数据库
    const message = await prisma.message.create({
      data: {
        chatId: sessionId,
        role,
        content,
        metadata: metadata || {},
      }
    })

    return NextResponse.json(message)
  } catch (error) {
    console.error("[POST /api/messages] Error:", error)
    return new NextResponse("Internal Server Error", { status: 500 })
  }
}

// GET: 获取某各会话的所有消息 (可选，防止前端调用 GET 报错)
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const sessionId = searchParams.get('sessionId')

  if (!sessionId) return new NextResponse("Missing sessionId", { status: 400 })

  try {
    const session = await auth()
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 })

    const messages = await prisma.message.findMany({
      where: { chatId: sessionId },
      orderBy: { createdAt: 'asc' }
    })

    return NextResponse.json(messages)
  } catch (error) {
    console.error("[GET /api/messages] Error:", error)
    return new NextResponse("Internal Server Error", { status: 500 })
  }
}