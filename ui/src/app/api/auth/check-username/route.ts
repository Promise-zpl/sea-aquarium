import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'

const usernamePattern = /^[A-Za-z0-9_]+$/

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const username = (searchParams.get('username') || '').trim()

  if (!username) {
    return NextResponse.json({ success: false, error: '用户名不能为空' }, { status: 400 })
  }

  if (!usernamePattern.test(username)) {
    return NextResponse.json({ success: false, error: '用户名格式不合法' }, { status: 400 })
  }

  const existing = await prisma.user.findUnique({
    where: { username },
    select: { id: true }
  })

  return NextResponse.json({ success: true, exists: !!existing })
}
