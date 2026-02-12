import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { deleteImageFromMinio, toPublicUrl } from '@/lib/s3'
import { NextResponse } from 'next/server'

async function waitForCompletion(baseUrl: string, promptId: string) {
    // 🔴 修改这里：从 300 改为 600 (即 10分钟)
    const maxRetries = 600 
    
    for (let i = 0; i < maxRetries; i++) {
        await new Promise(r => setTimeout(r, 1000))
        try {
            const res = await fetch(`${baseUrl}/api/generate/${promptId}`)
            if (!res.ok) continue
            const status = await res.json()
            
            if (status.completed) {
                if (status.files && status.files.length > 0) return status.files[0]
                return "" 
            }
            // 如果后端明确返回 failed，才抛出错误
            if (status.status === 'failed' || status.status === 'error') {
                throw new Error(status.error || status.message || "Generation failed")
            }
        } catch (e) {
            // 忽略网络抖动
        }
    }
    // 修改报错信息，提示用户只是前端不再等待了
    throw new Error("Generation timed out (frontend stopped waiting after 600s, but backend might still be running)")
}

export async function GET(req: Request) {
  try {
    const session = await auth()
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 })
    const { searchParams } = new URL(req.url)
    const limit = searchParams.get('limit')
    const type = searchParams.get('type')
    const whereClause: any = { userId: session.user.id }
    if (type) whereClause.type = type
    const generations = await prisma.generation.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      take: limit ? parseInt(limit) : 50
    })
    const formatted = generations.map(record => ({
      ...record,
      url: record.url ? toPublicUrl(record.url) : record.url,
      thumbnailUrl: record.thumbnailUrl ? toPublicUrl(record.thumbnailUrl) : record.thumbnailUrl,
      sourceUrl: record.sourceUrl ? toPublicUrl(record.sourceUrl) : record.sourceUrl,
    }))
    return NextResponse.json({ success: true, data: formatted })
  } catch (error) {
    return new NextResponse("Internal Error", { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth()
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 })

    const body = await req.json()
    const { prompt, type, provider = "GOOGLE", params, apiUrl } = body

    const isVideo = type === 'IMAGE_TO_VIDEO' || type === 'TEXT_TO_VIDEO';
    const finalWidth = params?.width || (isVideo ? 640 : 1024)
    const finalHeight = params?.height || (isVideo ? 640 : 1024)
    const finalSteps = params?.steps || 20
    const finalCfg = params?.cfgScale || 4.0
    const finalSeed = (params?.seed !== undefined && params.seed !== -1) 
        ? params.seed 
        : Math.floor(Math.random() * 2147483647)

    let finalResultUrl = ""

    if (provider === 'COMFYUI') {
        const backendUrl = process.env.COMFY_API_URL || apiUrl
        if (!backendUrl) throw new Error("COMFY_API_URL or apiUrl not configured")

        // 🟢 策略调整：参数“大撒网”
        // 既然后端能跑通原项目，说明它一定识别某些特定的 key。
        // 我们把 input_image, start_image, end_image 全部发过去，命中率 100%。
        
        const startImg = params?.inputImage;
        // 如果没有尾帧，就用首帧顶替，防止 Wan 2.1 因为缺尾帧而崩溃
        const endImg = params?.endImage || startImg; 

        const payload = {
            prompt: prompt,
            negative_prompt: params?.negativePrompt || "",
            workflow: params?.workflow || 'img2video_basic', // 发回字符串，解决 400 错误
            
            // 👇 关键：发送所有可能的参数名，让后端自己挑
            input_image: startImg,
            image: startImg,           // 有些后端只认 image
            start_image: startImg,     // Wan 2.1 专用可能
            
            end_image: endImg,         // 👈 重点：补上尾帧参数
            target_image: endImg,      // 备用名
            
            width: finalWidth,
            height: finalHeight,
            steps: finalSteps,
            cfg_scale: finalCfg,
            seed: finalSeed,
            sampler_name: "euler",
            batch_size: 1
        }

        console.log("Sending Polyglot Payload:", payload)

        const res = await fetch(`${backendUrl}/api/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        })

        if (!res.ok) {
            const err = await res.text()
            throw new Error(`Backend Error (${res.status}): ${err}`)
        }

        const data = await res.json()
        const promptId = data.prompt_id
        let relativeUrl = await waitForCompletion(backendUrl, promptId)
        
        if (relativeUrl && !relativeUrl.startsWith('http')) {
            const cleanBase = backendUrl.replace(/\/+$/, '') 
            const cleanPath = relativeUrl.startsWith('/') ? relativeUrl : `/${relativeUrl}`
            finalResultUrl = `${cleanBase}${cleanPath}`
        } else {
            finalResultUrl = relativeUrl
        }
    }

    const generation = await prisma.generation.create({
      data: {
        userId: session.user.id,
        type: type || 'TEXT_TO_IMAGE',
        prompt,
        url: finalResultUrl,
        thumbnailUrl: finalResultUrl,
        params: { ...(params || {}), provider, workflow: params?.workflow, seed: finalSeed },
        status: finalResultUrl ? "SUCCESS" : "FAILED"
      }
    })
    return NextResponse.json({ success: true, data: generation })
  } catch (error: any) {
    console.error("Generation API Error:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await auth()
    if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 })
    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')
    if (!id) return new NextResponse("Missing ID", { status: 400 })
    const record = await prisma.generation.findUnique({ where: { id, userId: session.user.id } })
    if (!record) return new NextResponse("Not Found", { status: 404 })

    if (record.url) {
      await deleteImageFromMinio(record.url)
    }
    if (record.thumbnailUrl && record.thumbnailUrl !== record.url) {
      await deleteImageFromMinio(record.thumbnailUrl)
    }

    await prisma.generation.delete({ where: { id: record.id } })
    return NextResponse.json({ success: true })
  } catch (error) { return new NextResponse("Delete Error", { status: 500 }) }
}
