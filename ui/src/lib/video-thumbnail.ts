import { spawn } from 'node:child_process'
import { uploadBufferToMinio, toPublicUrl } from '@/lib/s3'

const CAPTURE_TIMESTAMPS = ['00:00:00.5', '00:00:01', '00:00:02', '00:00:03', '00:00:04', '00:00:05']
const BLACK_FRAME_THRESHOLD = 98

export async function generateVideoThumbnailUrl(
  videoUrl: string,
  generationId: string
): Promise<string | null> {
  try {
    const buffer = await extractVideoFrameBuffer(toPublicUrl(videoUrl))
    if (!buffer) return null

    const fileName = `thumbnail_${generationId}_${Date.now()}.jpg`
    return await uploadBufferToMinio(buffer, fileName, 'image/jpeg')
  } catch (error) {
    console.error('[thumbnail] Failed to generate thumbnail:', error)
    return null
  }
}

export async function isThumbnailMostlyBlack(imageUrl: string): Promise<boolean> {
  try {
    const pblack = await analyzeBlackframePercentage(toPublicUrl(imageUrl))
    if (pblack === null) return false
    return pblack >= BLACK_FRAME_THRESHOLD
  } catch (error) {
    console.warn('[thumbnail] Failed to analyze thumbnail blackness:', error)
    return false
  }
}

async function extractVideoFrameBuffer(videoUrl: string): Promise<Buffer | null> {
  let lastError: Error | null = null

  for (const timestamp of CAPTURE_TIMESTAMPS) {
    try {
      const result = await extractFrameWithBlackframeInfo(videoUrl, timestamp)
      if (result.pblack === null || result.pblack < BLACK_FRAME_THRESHOLD) {
        return result.buffer
      }
    } catch (error) {
      lastError = error instanceof Error ? error : new Error('ffmpeg failed')
    }
  }

  if (lastError) throw lastError
  return null
}

function extractFrameWithBlackframeInfo(
  videoUrl: string,
  timestamp: string
): Promise<{ buffer: Buffer | null; pblack: number | null }> {
  return new Promise((resolve, reject) => {
    const args = [
      '-hide_banner',
      '-loglevel',
      'info',
      '-ss',
      timestamp,
      '-i',
      videoUrl,
      '-frames:v',
      '1',
      '-vf',
      'blackframe=amount=98:threshold=32',
      '-f',
      'image2pipe',
      '-vcodec',
      'mjpeg',
      'pipe:1'
    ]

    const ffmpeg = spawn('ffmpeg', args, { stdio: ['ignore', 'pipe', 'pipe'] })
    const chunks: Buffer[] = []
    const errors: Buffer[] = []

    ffmpeg.stdout.on('data', (chunk: Buffer) => {
      chunks.push(chunk)
    })

    ffmpeg.stderr.on('data', (chunk: Buffer) => {
      errors.push(chunk)
    })

    ffmpeg.on('error', (error) => {
      reject(error)
    })

    ffmpeg.on('close', (code) => {
      const stderr = Buffer.concat(errors).toString('utf8')
      const pblackMatch = stderr.match(/pblack:\s*([0-9.]+)/)
      const pblack = pblackMatch ? Number.parseFloat(pblackMatch[1]) : null

      if (code === 0 && chunks.length > 0) {
        resolve({ buffer: Buffer.concat(chunks), pblack })
        return
      }

      reject(new Error(stderr || 'ffmpeg failed to extract frame'))
    })
  })
}

function analyzeBlackframePercentage(imageUrl: string): Promise<number | null> {
  return new Promise((resolve, reject) => {
    const args = [
      '-hide_banner',
      '-loglevel',
      'info',
      '-i',
      imageUrl,
      '-vf',
      'blackframe=amount=98:threshold=32',
      '-f',
      'null',
      '-'
    ]

    const ffmpeg = spawn('ffmpeg', args, { stdio: ['ignore', 'ignore', 'pipe'] })
    const errors: Buffer[] = []

    ffmpeg.stderr.on('data', (chunk: Buffer) => {
      errors.push(chunk)
    })

    ffmpeg.on('error', (error) => {
      reject(error)
    })

    ffmpeg.on('close', (code) => {
      const stderr = Buffer.concat(errors).toString('utf8')
      const pblackMatch = stderr.match(/pblack:\s*([0-9.]+)/)
      const pblack = pblackMatch ? Number.parseFloat(pblackMatch[1]) : null

      if (code === 0) {
        resolve(pblack)
        return
      }

      reject(new Error(stderr || 'ffmpeg failed to analyze blackframe'))
    })
  })
}
