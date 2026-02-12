import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { uploadBase64ImageToMinio, toMinioPath, toPublicUrl } from '@/lib/s3'

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const generationId = body?.generationId
    const thumbnailDataUrl = body?.thumbnailDataUrl

    if (!generationId || !thumbnailDataUrl) {
      return NextResponse.json({ success: false, error: 'Missing parameters' }, { status: 400 })
    }

    const generation = await prisma.generation.findUnique({ where: { id: generationId } })
    if (!generation || generation.userId !== session.user.id) {
      return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 })
    }

    if (generation.type !== 'TEXT_TO_VIDEO' && generation.type !== 'IMAGE_TO_VIDEO') {
      return NextResponse.json({ success: false, error: 'Invalid generation type' }, { status: 400 })
    }

    const fileName = `thumbnail_${generationId}_${Date.now()}.jpg`
    const thumbnailUrl = await uploadBase64ImageToMinio(thumbnailDataUrl, fileName)

    if (!thumbnailUrl) {
      return NextResponse.json({ success: false, error: 'Upload failed' }, { status: 500 })
    }

    const updated = await prisma.generation.update({
      where: { id: generationId },
      data: { thumbnailUrl: toMinioPath(thumbnailUrl) },
    })

    return NextResponse.json({ success: true, data: { thumbnailUrl: toPublicUrl(updated.thumbnailUrl) } })
  } catch (error) {
    console.error('Upload thumbnail error:', error)
    return NextResponse.json({ success: false, error: 'Failed to upload thumbnail' }, { status: 500 })
  }
}
