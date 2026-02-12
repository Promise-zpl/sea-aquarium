// 文件路径: ui/src/lib/s3.ts

import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3'

// 初始化 S3 客户端
const s3Client = new S3Client({
  region: process.env.MINIO_REGION || 'us-east-1',
  endpoint: process.env.MINIO_ENDPOINT || 'http://localhost:9000',
  forcePathStyle: true, // 连接 MinIO 必须设为 true
  credentials: {
    accessKeyId: process.env.MINIO_ACCESS_KEY || 'admin',
    secretAccessKey: process.env.MINIO_SECRET_KEY || 'password123',
  },
})

const getPublicBase = () => {
  const rawBase = process.env.MINIO_PUBLIC_URL || 'http://localhost:9000'
  let base = rawBase.replace(/\/+$/, '')
  const bucketName = process.env.MINIO_BUCKET_NAME || 'ai-generated'
  const bucketSuffix = `/${bucketName}`
  if (base.endsWith(bucketSuffix)) {
    base = base.slice(0, -bucketSuffix.length)
  }
  return base
}

export const toPublicUrl = (pathOrUrl: string | null | undefined) => {
  if (!pathOrUrl) return pathOrUrl || ''
  if (pathOrUrl.startsWith('http')) return pathOrUrl
  const bucketName = process.env.MINIO_BUCKET_NAME || 'ai-generated'
  const cleaned = pathOrUrl.replace(/^\/+/, '')
  if (!cleaned.startsWith(`${bucketName}/`)) {
    return pathOrUrl
  }
  return `${getPublicBase()}/${cleaned}`
}

export const toMinioPath = (pathOrUrl: string | null | undefined) => {
  if (!pathOrUrl) return ''
  const bucketName = process.env.MINIO_BUCKET_NAME || 'ai-generated'
  if (!pathOrUrl.startsWith('http')) {
    const cleaned = pathOrUrl.replace(/^\/+/, '')
    if (cleaned.startsWith(`${bucketName}/`)) return cleaned
    if (!cleaned.includes('/')) return `${bucketName}/${cleaned}`
    return cleaned
  }
  try {
    const base = getPublicBase()
    if (pathOrUrl.startsWith(base)) {
      const trimmed = pathOrUrl.slice(base.length).replace(/^\/+/, '')
      if (trimmed.startsWith(`${bucketName}/`)) return trimmed
      return `${bucketName}/${trimmed}`
    }
    const parsed = new URL(pathOrUrl)
    const trimmed = parsed.pathname.replace(/^\/+/, '')
    if (trimmed.startsWith(`${bucketName}/`)) return trimmed
    return `${bucketName}/${trimmed}`
  } catch {
    const trimmed = pathOrUrl.replace(/^\/+/, '')
    if (trimmed.startsWith(`${bucketName}/`)) return trimmed
    return `${bucketName}/${trimmed}`
  }
}

const buildPublicUrl = (bucketName: string, key: string) => {
  return `${getPublicBase()}/${bucketName}/${key}`
}

const inferContentType = (fileName: string, responseContentType: string | null) => {
  if (responseContentType && responseContentType !== 'application/octet-stream') {
    return responseContentType
  }
  const ext = fileName.split('.').pop()?.toLowerCase()
  if (!ext) return 'application/octet-stream'
  if (ext === 'mp4') return 'video/mp4'
  if (ext === 'webm') return 'video/webm'
  if (ext === 'mov') return 'video/quicktime'
  if (ext === 'png') return 'image/png'
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg'
  if (ext === 'gif') return 'image/gif'
  if (ext === 'webp') return 'image/webp'
  return 'application/octet-stream'
}

const getMinioKey = (fileUrlOrPath: string) => {
  const bucketName = process.env.MINIO_BUCKET_NAME || 'ai-generated'
  const path = toMinioPath(fileUrlOrPath)
  if (path.startsWith(`${bucketName}/`)) {
    return path.slice(bucketName.length + 1)
  }
  return path
}

/**
 * 将图片 URL 转存到 MinIO
 * @param imageUrl 原始图片地址 (ComfyUI 的临时地址)
 * @param fileName 保存的文件名
 * @returns MinIO 上的永久访问地址
 */
export async function uploadImageToMinio(
  imageUrl: string, 
  fileName: string
): Promise<string | null> {
  try {
    console.log(`[S3] 开始转存图片: ${imageUrl}`)
    
    // 1. 从 ComfyUI 下载图片
    const response = await fetch(imageUrl)
    if (!response.ok) {
      throw new Error(`无法从 ComfyUI 下载图片: ${response.status} ${response.statusText}`)
    }
    
    const arrayBuffer = await response.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    
    // 2. 上传到 MinIO
    const bucketName = process.env.MINIO_BUCKET_NAME || 'ai-generated'
    const key = fileName

    const contentType = inferContentType(fileName, response.headers.get('content-type'))
    const command = new PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      Body: buffer,
      ContentType: contentType,
    })

    await s3Client.send(command)
    console.log(`[S3] 图片上传成功: ${key}`)

    // 3. 返回 MinIO 的永久链接
    return buildPublicUrl(bucketName, key)

  } catch (error) {
    console.error('[S3] 上传失败:', error)
    return null
  }
}

/**
 * 👇👇👇【新增】从 MinIO 删除图片
 */
export async function deleteImageFromMinio(fileUrl: string): Promise<boolean> {
  try {
    if (!fileUrl) return false

    // 从 URL 中解析出文件名 (Key)
    // URL 格式: http://<host>:9000/<bucket>/gen_xxxx.png
    const fileName = getMinioKey(fileUrl)
    
    if (!fileName || fileName.length < 5) return false

    const bucketName = process.env.MINIO_BUCKET_NAME || 'ai-generated'

    console.log(`[S3] 正在删除文件: Bucket=${bucketName}, Key=${fileName}`)

    const command = new DeleteObjectCommand({
      Bucket: bucketName,
      Key: fileName,
    })

    await s3Client.send(command)
    console.log(`[S3] 文件删除成功: ${fileName}`)
    return true

  } catch (error) {
    console.error('[S3] 删除文件失败:', error)
    return false
  }
}

export async function uploadBase64ImageToMinio(
  dataUrl: string,
  fileName: string
): Promise<string | null> {
  try {
    const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/)
    if (!match) {
      throw new Error('Invalid data URL for image')
    }

    const contentType = match[1]
    const base64Data = match[2]
    const buffer = Buffer.from(base64Data, 'base64')

    const bucketName = process.env.MINIO_BUCKET_NAME || 'ai-generated'
    const key = fileName

    const command = new PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      Body: buffer,
      ContentType: contentType,
    })

    await s3Client.send(command)

    return buildPublicUrl(bucketName, key)
  } catch (error) {
    console.error('[S3] Base64 上传失败:', error)
    return null
  }
}

export async function uploadBufferToMinio(
  buffer: Buffer,
  fileName: string,
  contentType = 'image/jpeg'
): Promise<string | null> {
  try {
    const bucketName = process.env.MINIO_BUCKET_NAME || 'ai-generated'
    const key = fileName

    const command = new PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      Body: buffer,
      ContentType: contentType,
    })

    await s3Client.send(command)

    return buildPublicUrl(bucketName, key)
  } catch (error) {
    console.error('[S3] Buffer 上传失败:', error)
    return null
  }
}
