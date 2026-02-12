import { NextRequest, NextResponse } from 'next/server'

/**
 * Workflows API Route
 * GET /api/workflows - 获取可用的工作流列表
 */
export async function GET(request: NextRequest) {
  try {
    // 从查询参数获取 API URL 和 API Key
    const apiUrl = request.nextUrl.searchParams.get('apiUrl')
    const apiKey = request.nextUrl.searchParams.get('apiKey')

    if (!apiUrl || !apiKey) {
      return NextResponse.json(
        { success: false, error: 'API URL and API Key are required' },
        { status: 400 }
      )
    }

    console.log('Fetching workflows from:', { apiUrl })

    // 调用外部 ComfyUI API 的工作流端点
    const response = await fetch(`${apiUrl}/api/workflows`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('ComfyUI workflows API error:', {
        status: response.status,
        statusText: response.statusText,
        errorText
      })
      return NextResponse.json(
        {
          success: false,
          error: `ComfyUI workflows API error: ${response.status} ${response.statusText}`,
          workflows: [] // 返回空数组作为后备
        },
        { status: response.status }
      )
    }

    const data = await response.json()

    // 根据OpenAPI规范处理响应格式
    let workflowNames: string[] = []

    if (data.workflows && Array.isArray(data.workflows)) {
      // 如果返回标准格式: { workflows: [{ name, type, nodes_count, input_params, description }, ...], total }
      workflowNames = data.workflows
        .filter((w: any) => w && typeof w.name === 'string' && w.name.trim().length > 0)
        .map((w: any) => w.name)

      console.log('Successfully fetched workflows from standard format:', {
        count: workflowNames.length,
        total: data.total,
        workflows: workflowNames.slice(0, 5)
      })
    } else if (Array.isArray(data)) {
      // 如果直接返回字符串数组: ["workflow1", "workflow2"]
      workflowNames = data
        .filter((w: unknown) => typeof w === 'string' && w.trim().length > 0)

      console.log('Successfully fetched workflows from array format:', {
        count: workflowNames.length,
        workflows: workflowNames.slice(0, 5)
      })
    } else if (data.data && Array.isArray(data.data)) {
      // 如果返回 { data: [...] }
      workflowNames = data.data
        .filter((w: unknown) => typeof w === 'string' && w.trim().length > 0)

      console.log('Successfully fetched workflows from data format:', {
        count: workflowNames.length,
        workflows: workflowNames.slice(0, 5)
      })
    } else {
      console.warn('Unexpected workflows API response format:', data)
      workflowNames = []
    }

    // 返回成功响应，符合前端期望的格式
    return NextResponse.json({
      success: true,
      workflows: workflowNames,
      count: workflowNames.length
    })

  } catch (error) {
    console.error('Workflows fetch error:', error)

    let errorMessage = 'Internal server error'
    if (error instanceof Error) {
      errorMessage = error.message
    }

    return NextResponse.json(
      {
        success: false,
        error: errorMessage,
        workflows: [] // 返回空数组作为后备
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