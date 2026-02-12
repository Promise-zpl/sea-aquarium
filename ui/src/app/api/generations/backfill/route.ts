import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import type { Prisma } from '@prisma/client'
import { toPublicUrl } from '@/lib/s3'
import { imageSize } from 'image-size'
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'

const parseParams = (params: unknown) => {
  if (!params) return {}
  if (typeof params === 'string') {
    try {
      return JSON.parse(params)
    } catch {
      return {}
    }
  }
  if (typeof params === 'object') return params as Record<string, unknown>
  return {}
}

const fetchImageDimensions = async (url: string) => {
  const response = await fetch(url)
  if (!response.ok) return null
  const arrayBuffer = await response.arrayBuffer()
  const buffer = Buffer.from(arrayBuffer)
  const result = imageSize(buffer)
  if (!result.width || !result.height) return null
  return { width: result.width, height: result.height }
}

export async function POST() {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }

  const records = await prisma.generation.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' }
  })

  let updated = 0
  let skipped = 0

  for (const record of records) {
    const params = parseParams(record.params)
    const nextParams: Record<string, unknown> = { ...params }

    if (nextParams.cfg === undefined && nextParams.cfg_scale !== undefined) {
      nextParams.cfg = nextParams.cfg_scale
    }

    const missingWidth = nextParams.width === undefined || nextParams.width === null
    const missingHeight = nextParams.height === undefined || nextParams.height === null

    if (missingWidth || missingHeight) {
      const sourceUrl = record.thumbnailUrl || record.url
      if (sourceUrl) {
        const publicUrl = toPublicUrl(sourceUrl)
        const dimensions = await fetchImageDimensions(publicUrl)
        if (dimensions) {
          nextParams.width = nextParams.width ?? dimensions.width
          nextParams.height = nextParams.height ?? dimensions.height
        }
      }
    }

    const changed = JSON.stringify(params) !== JSON.stringify(nextParams)
    if (changed) {
      await prisma.generation.update({
        where: { id: record.id },
        data: { params: nextParams as Prisma.InputJsonValue }
      })
      updated += 1
    } else {
      skipped += 1
    }
  }

  return NextResponse.json({ success: true, updated, skipped })
}
