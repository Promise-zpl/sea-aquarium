import { NextRequest, NextResponse } from 'next/server'
import type { ComfyUIGenerateRequest, ComfyUIGenerateResponse } from '@/types/text-to-image'
// 👇【新增】导入身份验证和数据库客户端
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { uploadImageToMinio, deleteImageFromMinio, toPublicUrl } from '@/lib/s3'

/**
 * Text-to-Image Generation API Route (ComfyUI Compatible)
 * POST /api/text-to-image/generate
 */
export async function POST(request: NextRequest) {
  const requestId = `gen_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

  console.log(`[${requestId}] 🚀 Starting text-to-image generation request`)

  try {
    // 👇【新增】第一步：检查用户是否登录
    const session = await auth()
    if (!session || !session.user || !session.user.id) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    const userId = session.user.id
    // 👆【新增结束】
    
    const body = await request.json()

    console.log(`[${requestId}] 📥 Request received:`, {
      hasPrompt: !!body.prompt,
      promptLength: body.prompt?.length || 0,
      hasWorkflow: !!body.workflow,
      hasApiUrl: !!body.apiUrl,
      hasApiKey: !!body.apiKey ? '***hidden***' : false
    })

    // Validate required fields - 只需要正向提示词和工作流
    if (!body.prompt || typeof body.prompt !== 'string') {
      console.log(`[${requestId}] ❌ Validation failed: Missing or invalid prompt`)
      return NextResponse.json(
        { success: false, error: 'Prompt is required and must be a string' },
        { status: 400 }
      )
    }

    if (!body.workflow || typeof body.workflow !== 'string') {
      console.log(`[${requestId}] ❌ Validation failed: Missing or invalid workflow`)
      return NextResponse.json(
        { success: false, error: 'Workflow is required and must be a string' },
        { status: 400 }
      )
    }

    // API URL 和 API Key 也需要，但可以通过环境变量或其他方式提供
    if (!body.apiUrl || typeof body.apiUrl !== 'string') {
      console.log(`[${requestId}] ❌ Validation failed: Missing or invalid API URL`)
      return NextResponse.json(
        { success: false, error: 'API URL is required and must be a string' },
        { status: 400 }
      )
    }

    if (!body.apiKey || typeof body.apiKey !== 'string') {
      console.log(`[${requestId}] ❌ Validation failed: Missing or invalid API Key`)
      return NextResponse.json(
        { success: false, error: 'API Key is required and must be a string' },
        { status: 400 }
      )
    }

    console.log(`[${requestId}] ✅ Basic validation passed`)

    const shouldOverrideWorkflow = !!body.overrideWorkflowSettings

    // Validate optional parameters（仅在需要覆盖工作流设置时关注）
    const validationErrors = []

    // Width 验证：必须是数字，在 64-2048 范围内，且是 8 的倍数
    if (body.width !== undefined) {
      if (typeof body.width !== 'number') {
        validationErrors.push('Width must be a number')
      } else if (body.width < 64 || body.width > 2048) {
        validationErrors.push('Width must be between 64 and 2048')
      } else if (body.width % 8 !== 0) {
        validationErrors.push(`Width must be divisible by 8 (current value: ${body.width}, nearest valid: ${Math.round(body.width / 8) * 8})`)
      }
    }

    // Height 验证：必须是数字，在 64-2048 范围内，且是 8 的倍数
    if (body.height !== undefined) {
      if (typeof body.height !== 'number') {
        validationErrors.push('Height must be a number')
      } else if (body.height < 64 || body.height > 2048) {
        validationErrors.push('Height must be between 64 and 2048')
      } else if (body.height % 8 !== 0) {
        validationErrors.push(`Height must be divisible by 8 (current value: ${body.height}, nearest valid: ${Math.round(body.height / 8) * 8})`)
      }
    }

    if (body.steps !== undefined && (typeof body.steps !== 'number' || body.steps < 1 || body.steps > 100)) {
      validationErrors.push('Steps must be a number between 1-100')
    }

    if (body.cfgScale !== undefined && (typeof body.cfgScale !== 'number' || body.cfgScale < 1 || body.cfgScale > 20)) {
      validationErrors.push('CFG Scale must be a number between 1.0-20.0')
    }

    if (body.batchSize !== undefined && (typeof body.batchSize !== 'number' || body.batchSize < 1 || body.batchSize > 4)) {
      validationErrors.push('Batch Size must be a number between 1-4')
    }

    // Denoise 验证：图生图降噪强度，范围 0.0-1.0
    if (body.denoise !== undefined && (typeof body.denoise !== 'number' || body.denoise < 0 || body.denoise > 1)) {
      validationErrors.push('Denoise must be a number between 0.0-1.0')
    }

    // Input image 验证：如果有输入图像，必须是有效的字符串
    if (body.inputImage !== undefined && (typeof body.inputImage !== 'string' || body.inputImage.trim() === '')) {
      validationErrors.push('Input image must be a non-empty string (filename or base64 data)')
    }

    if (validationErrors.length > 0) {
      console.log(`[${requestId}] ❌ Optional parameter validation failed:`, validationErrors)
      return NextResponse.json(
        { success: false, error: validationErrors.join('; ') },
        { status: 400 }
      )
    }

    console.log(`[${requestId}] ✅ All validation passed`)

    // Prepare the request to ComfyUI API
    // 默认情况下只传递必要字段；仅在开启覆盖工作流设置时附带高级参数
    const apiRequestData: ComfyUIGenerateRequest = {
      prompt: body.prompt,
      negative_prompt: body.negativePrompt || '',
      workflow: body.workflow
    }

    // (注意：我把之前代码里这里的 create 移到了下面，确保参数完整)

    if (shouldOverrideWorkflow) {
      apiRequestData.input_image = body.inputImage || undefined
      apiRequestData.denoise = body.denoise || undefined
      apiRequestData.width = body.width || 1024
      apiRequestData.height = body.height || 1024
      apiRequestData.steps = body.steps || 20
      apiRequestData.cfg_scale = body.cfgScale || 7.0
      apiRequestData.seed = body.seed || -1
      apiRequestData.sampler_name = body.samplerName || 'euler'
      apiRequestData.batch_size = body.batchSize || 1
      apiRequestData.output_format = body.outputFormat || 'png'
      apiRequestData.custom_params = body.customParams
    }

    // 👇【新增】3. 创建数据库记录 (发送请求前)
    // 移动到这里，确保 apiRequestData 已经包含了所有可能的覆盖参数
    const paramsToStore = {
      ...apiRequestData,
      cfg: apiRequestData.cfg_scale,
      provider: body.provider || 'COMFYUI'
    }

    const newGeneration = await prisma.generation.create({
      data: {
        userId: userId,
        type: 'TEXT_TO_IMAGE',
        prompt: body.prompt,
        url: '', // 还没生成好，先留空
        status: 'PENDING',
        params: JSON.stringify(paramsToStore), // 把此次参数存起来
      }
    })
    console.log(`[${requestId}] 📝 Database record created: ${newGeneration.id}`)
    // 👆【新增结束】

    console.log(`[${requestId}] 🔧 Prepared ComfyUI API request:`, {
      apiUrl: body.apiUrl,
      workflow: body.workflow,
      promptPreview: body.prompt.substring(0, 100) + (body.prompt.length > 100 ? '...' : ''),
      promptLength: body.prompt.length,
      negativePromptLength: body.negativePrompt?.length || 0,
      hasInputImage: !!body.inputImage,
      inputImageType: body.inputImage ? (body.inputImage.startsWith('data:') ? 'base64' : 'filename') : null,
      denoise: apiRequestData.denoise,
      width: apiRequestData.width,
      height: apiRequestData.height,
      steps: apiRequestData.steps,
      cfg_scale: apiRequestData.cfg_scale,
      seed: apiRequestData.seed,
      sampler_name: apiRequestData.sampler_name,
      batch_size: apiRequestData.batch_size,
      output_format: apiRequestData.output_format,
      hasCustomParams: !!body.customParams,
      customParamsKeys: body.customParams ? Object.keys(body.customParams) : []
    })

    // 👇【修改】确定最终发给 ComfyUI 的地址 (优先用环境变量，解决 Docker 网络孤岛)
    const comfyApiUrl = process.env.COMFYUI_API_URL_INTERNAL || body.apiUrl
    // 👆【修改结束】

    // 将发送给 API 服务器的完整请求体输出到控制台
    const fullOutgoingRequest = {
      url: `${comfyApiUrl}/api/generate`, // 👇【修改】使用了 comfyApiUrl
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // 避免泄露真实密钥，日志中只输出占位符
        Authorization: body.apiKey ? 'Bearer ***hidden***' : undefined
      },
      body: apiRequestData,
      overrideWorkflowSettings: shouldOverrideWorkflow
    }
    console.log(`[${requestId}] 🧾 Full outgoing request to API server:`, JSON.stringify(fullOutgoingRequest, null, 2))

    console.log(`[${requestId}] 📡 Sending request to ComfyUI API at: ${comfyApiUrl}/api/generate`) // 👇【修改】使用了 comfyApiUrl

    // Call the external ComfyUI API
    const fetchStartTime = Date.now()
    // 👇【修改】使用了 comfyApiUrl
    const response = await fetch(`${comfyApiUrl}/api/generate`, {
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
      // 👇【新增】4. 错误处理：如果 API 失败，更新数据库状态
      await prisma.generation.update({
        where: { id: newGeneration.id },
        data: { status: 'FAILED' }
      })
      // 👆【新增结束】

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
      totalProcessingTime: Date.now() - parseInt(requestId.split('_')[1])
    })

    if (!jobId) {
      // 👇【新增】4. 错误处理：没有 Job ID 也算失败
      await prisma.generation.update({
        where: { id: newGeneration.id },
        data: { status: 'FAILED' }
      })
      // 👆【新增结束】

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
    const responseTime = Date.now() - parseInt(requestId.split('_')[1])
    console.log(`[${requestId}] 🎉 Request completed successfully in ${responseTime}ms`)

    return NextResponse.json({
      success: true,
      job_id: jobId, // 使用 prompt_id 作为 job_id 返回，保持向后兼容
      generationId: newGeneration.id, // 👇【新增】返回数据库记录的 ID，供前端轮询使用
      status: apiResponse.status,
      message: apiResponse.message
    })

  } catch (error) {
    // 这里如果发生异常（比如 auth 失败或 prisma 失败），generation 可能还没创建，
    // 或者上面的 catch 没法访问到 newGeneration 变量。
    // 在这个简单的结构中，我们只记录日志返回 500。
    const responseTime = Date.now() - parseInt(requestId.split('_')[1])
    console.error(`[${requestId}] 💥 Text-to-image generation error after ${responseTime}ms:`, error)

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

//修改
/**
 * GET /api/text-to-image/generate
 * 获取当前用户的生成历史记录
 */
// ui/src/app/api/text-to-image/generate/route.ts 的 GET 部分
export async function GET(request: NextRequest) {
  const requestId = `hist_${Date.now()}`
  try {
    // 1. 🔐 身份验证
    const session = await auth()
    
    // 【探针 1】打印 Session 信息
    console.log(`[${requestId}] 🔍 GET History Request`)
    console.log(`[${requestId}] Session User:`, session?.user)

    if (!session || !session.user || !session.user.id) {
      console.log(`[${requestId}] ❌ Unauthorized: No session or user id`)
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    const userId = session.user.id
    console.log(`[${requestId}] 👤 Target UserID: ${userId}`)

    // 2. 🔍 从数据库查询
    const history = await prisma.generation.findMany({
      where: {
        userId: userId,
        type: 'TEXT_TO_IMAGE',
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 50,
    })

    // 【探针 2】打印查询结果数量
    console.log(`[${requestId}] 📦 Found ${history.length} records in DB for user ${userId}`)
    
    // 如果数量为 0，顺便打印一下数据库里最近的一条记录是谁的，方便对比
    if (history.length === 0) {
        const anyRecord = await prisma.generation.findFirst({ orderBy: { createdAt: 'desc' } })
        console.log(`[${requestId}] ⚠️ DB is empty for this user. Just checking, latest record in DB belongs to: ${anyRecord?.userId}`)
    }

    // 3. 格式化数据 (保持之前的逻辑，略微简化展示)
    const formattedHistory = history.map(record => {
      let params: any = {}
      try {
        if (typeof record.params === 'string') {
            params = JSON.parse(record.params)
        } else if (typeof record.params === 'object') {
            params = record.params
        }
      } catch (e) {
        console.error(`[${requestId}] JSON Parse Error`, e)
      }

      return {
        id: record.id,
        jobId: params['job_id'] || record.id,
        prompt: record.prompt,
        url: record.status === 'SUCCESS' ? toPublicUrl(record.url) : null,
        status: record.status.toLowerCase(),
        width: params['width'] || 1024,
        height: params['height'] || 1024,
        createdAt: record.createdAt,
        workflow: params['workflow'] || 'default',
        // 确保 images 数组存在
        images: (record.status === 'SUCCESS' && record.url) ? [toPublicUrl(record.url)] : [],
      }
    })

    return NextResponse.json({
      success: true,
      data: formattedHistory
    })

  } catch (error) {
    console.error(`[${requestId}] 💥 Error fetching history:`, error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch history' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/text-to-image/generate?id=xxx
 * 删除指定的生成记录
 */
export async function DELETE(request: NextRequest) {
  try {
    // 1. 🔐 身份验证 (防止删了别人的图)
    const session = await auth()
    if (!session || !session.user || !session.user.id) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    const userId = session.user.id

    // 2. 获取要删除的 ID
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json({ success: false, error: 'ID is required' }, { status: 400 })
    }

    // 3. 🛡️ 安全检查：确认这条记录属于当前用户
    const record = await prisma.generation.findUnique({
      where: { id },
    })

    if (!record) {
      return NextResponse.json({ success: false, error: 'Record not found' }, { status: 404 })
    }

    if (record.userId !== userId) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    // 👇👇👇【新增】先删除 MinIO 里的文件 👇👇👇
    if (record.url) {
        // 只有当 url 存在且看似有效时才尝试删除
        await deleteImageFromMinio(record.url)
    }
    // 👆👆👆【新增结束】👆👆👆

    // 4. 🗑️ 从数据库彻底删除
    await prisma.generation.delete({
      where: { id },
    })

    console.log(`[DELETE] User ${userId} deleted generation ${id}`)

    return NextResponse.json({ success: true })

  } catch (error) {
    console.error('[DELETE] Error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to delete generation' },
      { status: 500 }
    )
  }
}
