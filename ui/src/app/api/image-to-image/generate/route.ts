import { NextRequest, NextResponse } from 'next/server'
import type { ComfyUIGenerateRequest, ComfyUIGenerateResponse } from '@/types/text-to-image'
import { auth } from '@/auth' // 👈 新增
import { prisma } from '@/lib/prisma' // 👈 新增
import { deleteImageFromMinio, toMinioPath, toPublicUrl } from '@/lib/s3' // 👈 新增

/**
 * Image-to-Image Generation API Route (ComfyUI Compatible)
 * POST /api/image-to-image/generate
 */
export async function POST(request: NextRequest) {
  const requestId = `img2img_gen_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

  console.log(`[${requestId}] 🚀 Starting image-to-image generation request`)

  try {
    const body = await request.json()

    console.log(`[${requestId}] 📥 Request received:`, {
      hasPrompt: !!body.prompt,
      promptLength: body.prompt?.length || 0,
      hasWorkflow: !!body.workflow,
      hasInputImage: !!body.inputImage,
      inputImageType: body.inputImage ? (body.inputImage.startsWith('data:') ? 'base64' : 'filename') : null,
      hasApiUrl: !!body.apiUrl,
      hasApiKey: !!body.apiKey ? '***hidden***' : false
    })

    // 验证必需字段 - 图生图需要正向提示词、工作流和输入图像
    if (!body.prompt || typeof body.prompt !== 'string') {
      console.log(`[${requestId}] ❌ Validation failed: Missing or invalid prompt`)
      return NextResponse.json(
        { success: false, error: '正向提示词是必需的且必须是字符串' },
        { status: 400 }
      )
    }

    if (!body.workflow || typeof body.workflow !== 'string') {
      console.log(`[${requestId}] ❌ Validation failed: Missing or invalid workflow`)
      return NextResponse.json(
        { success: false, error: '工作流是必需的且必须是字符串' },
        { status: 400 }
      )
    }

    // 图生图必须提供输入图像
    if (!body.inputImage || typeof body.inputImage !== 'string') {
      console.log(`[${requestId}] ❌ Validation failed: Missing or invalid input image`)
      return NextResponse.json(
        { success: false, error: '输入图像是必需的，必须是文件名或base64数据' },
        { status: 400 }
      )
    }

    if (!body.apiUrl || typeof body.apiUrl !== 'string') {
      console.log(`[${requestId}] ❌ Validation failed: Missing or invalid API URL`)
      return NextResponse.json(
        { success: false, error: 'API URL是必需的且必须是字符串' },
        { status: 400 }
      )
    }

    if (!body.apiKey || typeof body.apiKey !== 'string') {
      console.log(`[${requestId}] ❌ Validation failed: Missing or invalid API Key`)
      return NextResponse.json(
        { success: false, error: 'API Key是必需的且必须是字符串' },
        { status: 400 }
      )
    }

    console.log(`[${requestId}] ✅ Basic validation passed`)

    // 验证可选参数
    const validationErrors = []

    // Denoise 验证：图生图降噪强度，范围 0.0-1.0
    if (body.denoise !== undefined) {
      if (typeof body.denoise !== 'number') {
        validationErrors.push('降噪强度必须是数字')
      } else if (body.denoise < 0 || body.denoise > 1) {
        validationErrors.push('降噪强度必须在 0.0-1.0 范围内')
      }
    }

    // Width 验证：必须是数字，在 64-2048 范围内，且是 8 的倍数
    if (body.width !== undefined) {
      if (typeof body.width !== 'number') {
        validationErrors.push('宽度必须是数字')
      } else if (body.width < 64 || body.width > 2048) {
        validationErrors.push('宽度必须在 64-2048 范围内')
      } else if (body.width % 8 !== 0) {
        validationErrors.push(`宽度必须是8的倍数 (当前值: ${body.width}, 最接近的有效值: ${Math.round(body.width / 8) * 8})`)
      }
    }

    // Height 验证：必须是数字，在 64-2048 范围内，且是 8 的倍数
    if (body.height !== undefined) {
      if (typeof body.height !== 'number') {
        validationErrors.push('高度必须是数字')
      } else if (body.height < 64 || body.height > 2048) {
        validationErrors.push('高度必须在 64-2048 范围内')
      } else if (body.height % 8 !== 0) {
        validationErrors.push(`高度必须是8的倍数 (当前值: ${body.height}, 最接近的有效值: ${Math.round(body.height / 8) * 8})`)
      }
    }

    if (body.steps !== undefined && (typeof body.steps !== 'number' || body.steps < 1 || body.steps > 100)) {
      validationErrors.push('采样步数必须是 1-100 之间的数字')
    }

    if (body.cfgScale !== undefined && (typeof body.cfgScale !== 'number' || body.cfgScale < 1 || body.cfgScale > 20)) {
      validationErrors.push('CFG Scale 必须是 1.0-20.0 之间的数字')
    }

    if (body.batchSize !== undefined && (typeof body.batchSize !== 'number' || body.batchSize < 1 || body.batchSize > 4)) {
      validationErrors.push('批次大小必须是 1-4 之间的数字')
    }

    if (validationErrors.length > 0) {
      console.log(`[${requestId}] ❌ Optional parameter validation failed:`, validationErrors)
      return NextResponse.json(
        { success: false, error: validationErrors.join('; ') },
        { status: 400 }
      )
    }

    console.log(`[${requestId}] ✅ All validation passed`)

    // 准备 ComfyUI API 请求 - 严格按照 openapi.json 的 GenerateRequest 定义
    // 必需字段：prompt, workflow
    // 有默认值的字段：negative_prompt (default ""), seed (default -1), output_format (default "png")
    // 可选字段：只在提供时才包含
    const apiRequestData: ComfyUIGenerateRequest = {
      prompt: body.prompt,
      workflow: body.workflow,
      input_image: body.inputImage,  // 图生图必须有输入图像
      // 有默认值的字段总是包含
      negative_prompt: body.negativePrompt !== undefined ? (body.negativePrompt || '') : '',
      seed: body.seed !== undefined && body.seed !== null ? body.seed : -1,
      output_format: body.outputFormat !== undefined && body.outputFormat !== null ? body.outputFormat : 'png',
    }

    // 可选字段（无默认值）：只在提供时才包含
    if (body.denoise !== undefined && body.denoise !== null) {
      apiRequestData.denoise = body.denoise
    }

    if (body.width !== undefined && body.width !== null) {
      apiRequestData.width = body.width
    }

    if (body.height !== undefined && body.height !== null) {
      apiRequestData.height = body.height
    }

    if (body.steps !== undefined && body.steps !== null) {
      apiRequestData.steps = body.steps
    }

    if (body.cfgScale !== undefined && body.cfgScale !== null) {
      apiRequestData.cfg_scale = body.cfgScale
    }

    if (body.samplerName !== undefined && body.samplerName !== null) {
      apiRequestData.sampler_name = body.samplerName
    }

    if (body.batchSize !== undefined && body.batchSize !== null) {
      apiRequestData.batch_size = body.batchSize
    }

    if (body.customParams !== undefined && body.customParams !== null) {
      apiRequestData.custom_params = body.customParams
    }

    // 👇👇👇【新增代码开始】👇👇👇
    // 1. 获取当前用户 ID
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    const userId = session.user.id

    const paramsToStore = {
      ...apiRequestData,
      workflow: apiRequestData.workflow,
      width: apiRequestData.width,
      height: apiRequestData.height,
      steps: apiRequestData.steps,
      cfg: apiRequestData.cfg_scale,
      seed: apiRequestData.seed,
      provider: body.provider || 'COMFYUI',
      // 👇👇👇【新增】保存原图的 MinIO 相对路径 👇👇👇
      source_image_url: toMinioPath(body.sourceImageUrl)
    }

    // 2. 在数据库创建 PENDING 记录
    const newGeneration = await prisma.generation.create({
      data: {
        userId: userId,
        type: 'IMAGE_TO_IMAGE', // 标记类型
        prompt: body.prompt,
        url: '', // 暂时为空，等生成完回填
        status: 'PENDING',
        params: JSON.stringify(paramsToStore),
      }
    })
    console.log(`[Image2Image] Database record created: ${newGeneration.id}`)
    // 👆👆👆【新增代码结束】👆👆👆

    // 记录完整的请求体（用于调试）
    const requestBodyForLog = { ...apiRequestData }
    // 如果 input_image 是 base64，只记录前100个字符
    if (requestBodyForLog.input_image && requestBodyForLog.input_image.startsWith('data:')) {
      requestBodyForLog.input_image = requestBodyForLog.input_image.substring(0, 100) + '...[base64 data truncated]'
    }
    // 如果 prompt 太长，截断显示
    if (requestBodyForLog.prompt && requestBodyForLog.prompt.length > 200) {
      requestBodyForLog.prompt = requestBodyForLog.prompt.substring(0, 200) + '...[truncated]'
    }
    // 如果 negative_prompt 太长，截断显示
    if (requestBodyForLog.negative_prompt && requestBodyForLog.negative_prompt.length > 200) {
      requestBodyForLog.negative_prompt = requestBodyForLog.negative_prompt.substring(0, 200) + '...[truncated]'
    }
    console.log(`[${requestId}] 📤 Complete ComfyUI request body:`, JSON.stringify(requestBodyForLog, null, 2))

    console.log(`[${requestId}] 📡 Sending request to ComfyUI API at: ${body.apiUrl}/api/generate`)

    // 调用外部 ComfyUI API
    const fetchStartTime = Date.now()
    const response = await fetch(`${body.apiUrl}/api/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${body.apiKey}`,
      },
      body: JSON.stringify(apiRequestData),
    })
    const fetchDuration = Date.now() - fetchStartTime

    console.log(`[${requestId}] ⏱️  API request completed in ${fetchDuration}ms`)
    console.log(`[${requestId}] 📄 API Response status: ${response.status} ${response.statusText}`)

    if (!response.ok) {
      const errorText = await response.text()
      console.error(`[${requestId}] ❌ ComfyUI API error:`, {
        status: response.status,
        statusText: response.statusText,
        errorText,
        fetchDuration
      })
      return NextResponse.json(
        {
          success: false,
          error: `ComfyUI API error: ${response.status} ${response.statusText}`
        },
        { status: response.status }
      )
    }

    const apiResponse: ComfyUIGenerateResponse = await response.json()

    // 新API返回 prompt_id，为了向后兼容，将其映射为 job_id
    const jobId = apiResponse.prompt_id || apiResponse.job_id

    console.log(`[${requestId}] ✅ ComfyUI API response:`, {
      success: !!jobId,
      prompt_id: apiResponse.prompt_id,
      job_id: jobId,
      client_id: apiResponse.client_id,
      status: apiResponse.status,
      message: apiResponse.message,
      workflow: apiResponse.workflow,
      hasImages: !!apiResponse.images && apiResponse.images.length > 0,
      imageCount: apiResponse.images?.length || 0,
      hasMetadata: !!apiResponse.metadata,
      totalProcessingTime: Date.now() - parseInt(requestId.split('_')[2])
    })

    if (!jobId) {
      console.error(`[${requestId}] ❌ No job_id or prompt_id in API response`)
      return NextResponse.json(
        {
          success: false,
          error: 'No job ID received from ComfyUI API'
        },
        { status: 500 }
      )
    }

    // Return success response with job_id (使用 prompt_id 作为 job_id 以保持向后兼容)
    const responseTime = Date.now() - parseInt(requestId.split('_')[2])
    console.log(`[${requestId}] 🎉 Image-to-image generation request completed successfully in ${responseTime}ms`)

    return NextResponse.json({
      success: true,
      job_id: jobId, // 使用 prompt_id 作为 job_id 返回，保持向后兼容
      generationId: newGeneration.id, // 👈 关键：把数据库 ID 返回给前端
      status: apiResponse.status,
      message: apiResponse.message || '图生图任务已创建',
      details: {
        inputImageType: body.inputImage.startsWith('data:') ? 'base64' : 'filename',
        denoise: apiRequestData.denoise,
        workflow: body.workflow
      }
    })

  } catch (error) {
    const responseTime = Date.now() - parseInt(requestId.split('_')[2])
    console.error(`[${requestId}] 💥 Image-to-image generation error after ${responseTime}ms:`, error)

    let errorMessage = 'Internal server error'
    if (error instanceof Error) {
      errorMessage = error.message
      console.error(`[${requestId}] 💥 Error details:`, {
        name: error.name,
        message: error.message,
        stack: error.stack
      })
    } else {
      console.error(`[${requestId}] 💥 Unknown error type:`, typeof error, error)
    }

    console.log(`[${requestId}] ❌ Request failed after ${responseTime}ms with error: ${errorMessage}`)

    return NextResponse.json(
      {
        success: false,
        error: errorMessage
      },
      { status: 500 }
    )
  }
}


export async function PUT() {
  return NextResponse.json(
    { success: false, error: 'Method not allowed' },
    { status: 405 }
  )
}

// 👇👇👇【新增 GET 函数：获取历史记录】👇👇👇
export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const userId = session.user.id

    // 查询该用户的图生图历史
    const history = await prisma.generation.findMany({
      where: { userId: userId, type: 'IMAGE_TO_IMAGE' },
      orderBy: { createdAt: 'desc' },
      take: 50,
    })

    // 格式化数据
    const formattedHistory = history.map(record => {
      let params: any = {}
      try {
        params = typeof record.params === 'string' ? JSON.parse(record.params) : record.params
      } catch (e) {}

      return {
        id: record.id,
        jobId: params['job_id'] || record.id,
        prompt: record.prompt,
        url: record.status === 'SUCCESS' ? toPublicUrl(record.url) : null,
        status: record.status.toLowerCase(),
        width: params['width'],
        height: params['height'],
        // 图生图特有字段
        inputImage: toPublicUrl(params['source_image_url'] || params['input_image']),
        denoise: params['denoise'],
        createdAt: record.createdAt,
        images: (record.status === 'SUCCESS' && record.url) ? [toPublicUrl(record.url)] : [],
      }
    })

    return NextResponse.json({ success: true, data: formattedHistory })
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to fetch history' }, { status: 500 })
  }
}

// 👇👇👇【新增 DELETE 函数：删除记录和文件】👇👇👇
export async function DELETE(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const userId = session.user.id

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })

    const record = await prisma.generation.findUnique({ where: { id } })
    if (!record) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    if (record.userId !== userId) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    // 1. 先删 MinIO 文件 (斩草除根)
    if (record.url) {
        await deleteImageFromMinio(record.url)
    }

    // 2. 再删数据库记录
    await prisma.generation.delete({ where: { id } })

    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ success: false }, { status: 500 })
  }
}
