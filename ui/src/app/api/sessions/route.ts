// ui/src/app/api/sessions/route.ts
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"

// GET: 获取会话列表
export async function GET() {
  try {
    const session = await auth()
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 })

    const chats = await prisma.chat.findMany({
      where: { userId: session.user.id },
      orderBy: { updatedAt: 'desc' },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' }
        }
      }
    })

    return NextResponse.json(chats)
  } catch (error) {
    console.error("[GET /api/sessions] Error:", error)
    return new NextResponse("Internal Server Error", { status: 500 })
  }
}

// POST: 创建新会话
export async function POST(req: Request) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      console.log("[POST /api/sessions] Unauthorized: No user session")
      return new NextResponse("Unauthorized", { status: 401 })
    }

    // 1. 解析请求数据
    const json = await req.json()
    console.log("[POST /api/sessions] Creating session:", { 
      title: json.title, 
      mode: json.mode 
    })
    
    // 2. 写入数据库
    const chat = await prisma.chat.create({
      data: {
        title: json.title,
        userId: session.user.id,
        // 确保字段名与 schema.prisma 完全一致
        mode: json.mode || 'single',
        sessionConfig: json.config || {}, 
      }
    })

    console.log("[POST /api/sessions] Success! Chat ID:", chat.id)
    return NextResponse.json(chat)

  } catch (error) {
    // 🔥 关键：打印详细错误日志
    console.error("[POST /api/sessions] DB Error:", error)
    return new NextResponse(
      JSON.stringify({ error: "Failed to create session", details: String(error) }), 
      { status: 500 }
    )
  }
}
