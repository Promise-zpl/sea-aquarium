import { NextResponse } from "next/server"
import { auth } from "@/auth"

export async function POST(req: Request) {
  try {
    const session = await auth()
    if (!session?.user) return new NextResponse("Unauthorized", { status: 401 })

    const formData = await req.formData()
    const file = formData.get('file') as File

    if (!file) return NextResponse.json({ error: "No file uploaded" }, { status: 400 })

    const apiUrl = formData.get('apiUrl')?.toString()
    const backendUrl = process.env.COMFY_API_URL || apiUrl
    if (!backendUrl) {
      return NextResponse.json({ error: "COMFY_API_URL or apiUrl not configured" }, { status: 500 })
    }

    console.log(`📤 Uploading ${file.name} to ${backendUrl}/api/upload_files`)

    const backendFormData = new FormData()
    backendFormData.append('file', file)

    // 🟢 必须请求 /api/upload_files (对应 server_setup.py)
    const res = await fetch(`${backendUrl}/api/upload_files`, {
      method: 'POST',
      body: backendFormData,
    })

    if (!res.ok) {
      const err = await res.text()
      throw new Error(`Backend upload failed: ${res.status} ${err}`)
    }

    const data = await res.json()
    // 成功返回: { "filename": "upload_xxx.png", ... }
    return NextResponse.json(data)

  } catch (error: any) {
    console.error("Upload Proxy Error:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
