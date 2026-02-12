import { NextRequest, NextResponse } from 'next/server'
import type { ComfyUIJobStatusResponse } from '@/types/text-to-image'
// 👇【新增】导入数据库和 S3 工具
import { prisma } from '@/lib/prisma'
import { uploadImageToMinio, toMinioPath, toPublicUrl } from '@/lib/s3'

type JobRouteContext = {
  params: Promise<{
    job_id?: string
  }>
}

/**
 * Text-to-Image Job Status API Route
 * GET /api/text-to-image/status/[job_id]
 */
export async function GET(
  request: NextRequest,
  context: JobRouteContext
) {
  const requestId = `status_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

  console.log(`[${requestId}] 🔍 Starting job status query`)

  try {
    const params = (await context.params) || {}
    const job_id = params.job_id as string | undefined

    // 👇【新增】尝试获取 generationId (用于更新数据库)
    // 注意：前端 useTextToImage.ts 需要修改 fetch URL 来传递这个参数
    const generationId = request.nextUrl.searchParams.get('generationId')

    console.log(`[${requestId}] 📥 Status query received:`, {
      job_id,
      generationId, // 👈 Log generationId
      headers: Object.fromEntries(request.headers.entries()),
      searchParams: Object.fromEntries(request.nextUrl.searchParams.entries())
    })

    if (!job_id || typeof job_id !== 'string') {
      console.log(`[${requestId}] ❌ Validation failed: Missing or invalid job_id`)
      return NextResponse.json(
        { success: false, error: 'Job ID is required and must be a string' },
        { status: 400 }
      )
    }

    // Get API URL and API Key from request headers or query params
    const apiUrlParam = request.headers.get('x-api-url') || request.nextUrl.searchParams.get('apiUrl')
    const apiKey = request.headers.get('x-api-key') || request.nextUrl.searchParams.get('apiKey')

    if (!apiUrlParam || !apiKey) {
      console.log(`[${requestId}] ❌ Validation failed: Missing API URL or API Key`)
      return NextResponse.json(
        { success: false, error: 'API URL and API Key are required' },
        { status: 400 }
      )
    }

    // 👇【新增】智能地址切换：服务端请求优先走 Docker 内网
    // 如果配置了 COMFYUI_API_URL_INTERNAL，则使用它来代替前端传来的 apiUrlParam
    // 这样解决了 "Next.js 在容器内访问不了 localhost" 的问题
    const targetApiUrl = process.env.COMFYUI_API_URL_INTERNAL || apiUrlParam

    console.log(`[${requestId}] 🔍 Querying job status:`, {
      job_id,
      targetUrl: targetApiUrl,
      originalUrl: apiUrlParam,
      hasApiKey: !!apiKey ? '***hidden***' : false
    })

    console.log(`[${requestId}] 📡 Sending status query to: ${targetApiUrl}/api/generate/${job_id}`)

    // Call the external ComfyUI API to get job status
    const fetchStartTime = Date.now()
    // 👇【修改】使用 targetApiUrl
    const response = await fetch(`${targetApiUrl}/api/generate/${job_id}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
    })
    const fetchDuration = Date.now() - fetchStartTime

    console.log(`[${requestId}] ⏱️  Status query completed in ${fetchDuration}ms`)
    console.log(`[${requestId}] 📄 Status API response status: ${response.status} ${response.statusText}`)

    if (!response.ok) {
      const errorText = await response.text()
      console.error(`[${requestId}] ❌ ComfyUI status API error:`, {
        job_id,
        status: response.status,
        statusText: response.statusText,
        errorText,
        fetchDuration
      })
      
      // 👇【新增】如果查询失败且有 generationId，更新数据库状态为失败
      if (generationId) {
         await prisma.generation.update({
            where: { id: generationId },
            data: { status: 'FAILED' }
         }).catch(e => console.error('Failed to update DB status to FAILED:', e))
      }

      return NextResponse.json(
        {
          success: false,
          error: `ComfyUI status API error: ${response.status} ${response.statusText}`
        },
        { status: response.status }
      )
    }

    const apiResponse: ComfyUIJobStatusResponse = await response.json()

    // 新API返回 files 字段，为了向后兼容，将其映射为 images
    let images = apiResponse.files || apiResponse.images || []
    
    // 新API返回 prompt_id，为了向后兼容，将其映射为 job_id
    const jobId = apiResponse.prompt_id || apiResponse.job_id || job_id

    // 👇【新增】关键逻辑：如果任务完成，拦截图片并转存 MinIO
    if (apiResponse.completed && images.length > 0) {
      console.log(`[${requestId}] 💾 Job completed with images. Starting S3 upload...`)
      
      const s3ImageUrls: string[] = []
      
      // 并行处理所有图片
      await Promise.all(images.map(async (imgUrl, index) => {
        try {
          // 1. 构造图片下载地址 (使用内网地址)
          // 如果 imgUrl 是相对路径 (如 /view?filename=...), 拼接 targetApiUrl
          // 如果已经是绝对路径，直接使用
          let downloadUrl = imgUrl
          if (imgUrl.startsWith('/')) {
             downloadUrl = `${targetApiUrl}${imgUrl}`
          } else if (!imgUrl.startsWith('http')) {
             // 防止有些返回既不是 / 开头也不是 http 开头
             downloadUrl = `${targetApiUrl}/${imgUrl}`
          }

          // 2. 生成文件名
          const timestamp = Date.now()
          const ext = imgUrl.includes('.png') ? 'png' : 'jpg'
          const fileName = `gen_${jobId}_${index}_${timestamp}.${ext}`

          // 3. 上传到 MinIO
          const s3Url = await uploadImageToMinio(downloadUrl, fileName)

           if (s3Url) {
            s3ImageUrls.push(s3Url)
           } else {
             console.error(`[${requestId}] Failed to upload image ${index} to S3`)
             s3ImageUrls.push(imgUrl) // 失败则回退使用原链接
           }
        } catch (e) {
          console.error(`[${requestId}] Error processing image ${index}:`, e)
          s3ImageUrls.push(imgUrl)
        }
      }))

      // 如果成功转存了图片，替换原来的 images 数组
      if (s3ImageUrls.length > 0) {
        images = s3ImageUrls
        
        // 4. 更新数据库
        if (generationId) {
          try {
            await prisma.generation.update({
              where: { id: generationId },
              data: {
                status: 'SUCCESS',
                // 保存第一张图作为主图
                url: toMinioPath(s3ImageUrls[0]),
                // 如果有 params 字段，也可以在这里更新完整的图片列表
                // 目前 schema 里 url 是 String，存第一张即可
              }
            })
            console.log(`[${requestId}] ✅ Database updated for generation ${generationId}`)
          } catch (dbError) {
            console.error(`[${requestId}] ❌ Failed to update database:`, dbError)
          }
        } else {
            console.warn(`[${requestId}] ⚠️ No generationId provided, skipping database update`)
        }
      }
    } else if (apiResponse.status === 'failed' && generationId) {
        // 如果任务失败，更新数据库
         await prisma.generation.update({
            where: { id: generationId },
            data: { status: 'FAILED' }
         }).catch(e => console.error('Failed to update DB status:', e))
    }
    // 👆【新增逻辑结束】

    console.log(`[${requestId}] ✅ ComfyUI status API response:`, {
      job_id,
      prompt_id: apiResponse.prompt_id,
      mapped_job_id: jobId,
      status: apiResponse.status,
      completed: apiResponse.completed,
      message: apiResponse.message,
      hasFiles: !!apiResponse.files && apiResponse.files.length > 0,
      fileCount: apiResponse.files?.length || 0,
      files: apiResponse.files || [],
      hasImages: images.length > 0,
      imageCount: images.length,
      images: images,
      hasError: !!apiResponse.error,
      errorMessage: apiResponse.error,
      elapsedTime: apiResponse.elapsed_time,
      totalQueryTime: Date.now() - parseInt(requestId.split('_')[1])
    })

    // Return the status response with backward compatibility
    // 将新API的字段映射为旧格式，同时保留新字段
    const responseTime = Date.now() - parseInt(requestId.split('_')[1])
    console.log(`[${requestId}] 🎉 Status query completed successfully in ${responseTime}ms`)

    return NextResponse.json({
      ...apiResponse,
      // 向后兼容字段
      job_id: jobId,
      images: images.map(imageUrl => toPublicUrl(imageUrl)), // 将 files 映射为 images (这里已经是 MinIO 的链接了)
      // 如果新API没有返回这些字段，尝试从 status 和 completed 推断
      progress: apiResponse.progress ?? (apiResponse.completed ? 100 : 0),
    })

  } catch (error) {
    const responseTime = Date.now() - parseInt(requestId.split('_')[1])
    console.error(`[${requestId}] 💥 Job status query error after ${responseTime}ms:`, error)

    let errorMessage = 'Internal server error'
    if (error instanceof Error) {
      errorMessage = error.message
      console.error(`[${requestId}] 💥 Status query error details:`, {
        name: error.name,
        message: error.message,
        stack: error.stack
      })
    } else {
      console.error(`[${requestId}] 💥 Unknown status query error type:`, typeof error, error)
    }

    console.log(`[${requestId}] ❌ Status query failed after ${responseTime}ms with error: ${errorMessage}`)

    return NextResponse.json(
      {
        success: false,
        error: errorMessage
      },
      { status: 500 }
    )
  }
}

// Handle other HTTP methods
export async function POST() {
  return NextResponse.json(
    { success: false, error: 'Method not allowed' },
    { status: 405 }
  )
}

export async function PUT() {
  return NextResponse.json(
    { success: false, error: 'Method not allowed' },
    { status: 405 }
  )
}

export async function DELETE() {
  return NextResponse.json(
    { success: false, error: 'Method not allowed' },
    { status: 405 }
  )
}
