// ui/src/app/api/sessions/[id]/route.ts
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"

export async function DELETE(
  req: Request,
  // 👇 关键修改 1：Next.js 15 要求 params 类型必须是 Promise
  props: { params: Promise<{ id: string }> }
) {
  // 👇 关键修改 2：在使用 params 之前必须先 await
  const params = await props.params;

  const session = await auth()
  if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 })

  // 只能删除属于自己的会话
  const count = await prisma.chat.deleteMany({
    where: {
      id: params.id, // 这里使用解包后的 id
      userId: session.user.id
    }
  })

  if (count.count === 0) {
    return new NextResponse("Not found or unauthorized", { status: 404 })
  }

  return NextResponse.json({ success: true })
}