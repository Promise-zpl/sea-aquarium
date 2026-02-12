import { NextRequest, NextResponse } from 'next/server'
import { CreateChatRequest, StreamChunk } from '@/types'
import { resolveLegacyRequest, prepareChatRequest, formatChatResponse, formatStreamChunk } from '@/lib/api/model-utils'
import { getAllProviders, findProviderByModelId } from '@/lib/api/provider-service'

/**
 * 检测消息是否包含图片（多模态格式）
 */
function hasMultimodalContent(messages: any[]): boolean {
  if (!messages || !Array.isArray(messages)) return false
  
  return messages.some((msg: any) => {
    if (!msg.content) return false
    
    // 如果是数组格式（多模态）
    if (Array.isArray(msg.content)) {
      return msg.content.some((item: any) => 
        item.type === 'image_url' || item.type === 'image'
      )
    }
    
    // 如果是字符串格式，检查是否包含 base64 图片
    if (typeof msg.content === 'string') {
      return msg.content.includes('data:image') || msg.content.includes('[image:')
    }
    
    return false
  })
}

/**
 * 将多模态消息转换为纯文本格式（移除图片部分）
 */
function convertMultimodalToText(messages: any[]): any[] {
  if (!messages || !Array.isArray(messages)) return messages
  
  return messages.map((msg: any) => {
    if (!msg.content) return msg
    
    // 如果是数组格式（多模态）
    if (Array.isArray(msg.content)) {
      // 提取所有文本部分
      const textParts = msg.content
        .filter((item: any) => item.type === 'text')
        .map((item: any) => item.text)
      
      const textContent = textParts.join(' ').trim()
      
      // 如果有图片，添加提示信息
      const hasImages = msg.content.some((item: any) => 
        item.type === 'image_url' || item.type === 'image'
      )
      
      if (hasImages && textContent) {
        return {
          ...msg,
          content: `${textContent} [注意：该模型不支持图片，图片已被忽略]`
        }
      } else if (hasImages && !textContent) {
        return {
          ...msg,
          content: '[注意：该模型不支持图片，无法处理纯图片消息]'
        }
      } else {
        return {
          ...msg,
          content: textContent || ''
        }
      }
    }
    
    // 如果是字符串格式，移除图片标记
    if (typeof msg.content === 'string') {
      let textContent = msg.content
      
      // 移除 [image:...] 格式的标记
      textContent = textContent.replace(/\[image:[^\]]+\]/g, '').trim()
      
      // 移除 base64 图片数据
      if (textContent.includes('data:image')) {
        const parts = textContent.split(',')
        if (parts.length > 1 && parts[0].startsWith('data:image')) {
          textContent = parts.slice(1).join(',').trim()
        }
      }
      
      // 如果原始内容包含图片但处理后为空，添加提示
      const originalHasImage = msg.content.includes('[image:') || msg.content.includes('data:image')
      if (originalHasImage && !textContent) {
        textContent = '[注意：该模型不支持图片，无法处理纯图片消息]'
      } else if (originalHasImage && textContent) {
        textContent = `${textContent} [注意：该模型不支持图片，图片已被忽略]`
      }
      
      return {
        ...msg,
        content: textContent
      }
    }
    
    return msg
  })
}

/**
 * 简化请求体中的 base64 图片内容，避免输出过多内容
 */
function simplifyRequestForLogging(requestData: any): any {
  if (!requestData || !requestData.messages) {
    return requestData
  }

  const simplified = JSON.parse(JSON.stringify(requestData))
  
  simplified.messages = simplified.messages.map((msg: any) => {
    if (!msg.content) return msg
    
    // 如果是数组格式（多模态）
    if (Array.isArray(msg.content)) {
      return {
        ...msg,
        content: msg.content.map((item: any) => {
          if (item.type === 'image_url' && item.image_url?.url) {
            const url = item.image_url.url
            if (url.startsWith('data:image')) {
              // 简化 base64：只显示前50个字符和总长度
              const base64Part = url.split(',')[1] || ''
              const preview = base64Part.substring(0, 50)
              const totalLength = base64Part.length
              return {
                ...item,
                image_url: {
                  url: `${url.split(',')[0]},[base64:${preview}... (total: ${totalLength} chars)]`
                }
              }
            }
          }
          return item
        })
      }
    }
    // 如果是字符串格式，检查是否包含 base64
    else if (typeof msg.content === 'string' && msg.content.includes('data:image')) {
      const parts = msg.content.split(',')
      if (parts.length > 1) {
        const base64Part = parts[1]
        const preview = base64Part.substring(0, 50)
        const totalLength = base64Part.length
        return {
          ...msg,
          content: `${parts[0]},[base64:${preview}... (total: ${totalLength} chars)]`
        }
      }
    }
    
    return msg
  })
  
  return simplified
}

export async function POST(request: NextRequest) {
  try {
    const body: CreateChatRequest = await request.json()

    // 验证必填字段
    if (!body.messages) {
      return NextResponse.json({
        success: false,
        error: {
          message: 'Missing required field: messages',
        },
      }, { status: 400 })
    }

    // 验证消息格式
    if (!Array.isArray(body.messages) || body.messages.length === 0) {
      return NextResponse.json({
        success: false,
        error: {
          message: 'Messages must be a non-empty array',
        },
      }, { status: 400 })
    }

    // 获取提供商信息（从请求中获取，或从环境变量作为后备）
    let providers: any[] = []

    // 新格式：优先使用请求中的提供商信息
    if (body.providers && Array.isArray(body.providers)) {
      providers = body.providers.map((provider: any) => ({
        id: provider.id,
        name: provider.name,
        baseUrl: provider.baseUrl,
        apiKey: provider.apiKey,
        models: provider.models,
        enabled: provider.enabled ?? true,
        createdAt: provider.createdAt || Date.now(),
        updatedAt: provider.updatedAt || Date.now(),
      }))
    }
    // 旧格式：从请求中提取单个provider信息
    else if (body.provider) {
      providers = [{
        id: body.provider.id,
        name: body.provider.name,
        baseUrl: body.provider.baseUrl,
        apiKey: body.provider.apiKey,
        models: body.provider.models,
        enabled: true,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }]
    }
    // 后备：尝试从环境变量或存储获取
    else {
      providers = await getAllProviders()
    }

    // 验证是否有可用的提供商
    if (providers.length === 0) {
      return NextResponse.json({
        success: false,
        error: {
          message: 'No providers available. Please configure at least one AI provider.',
          code: 'NO_PROVIDERS'
        },
      }, { status: 400 })
    }

    // 解析模型请求（支持新旧格式）
    const requestResolution = resolveLegacyRequest(body, providers)

    if (!requestResolution.useLegacy && requestResolution.resolutions.length === 0) {
      return NextResponse.json({
        success: false,
        error: {
          message: requestResolution.error || 'No valid models specified',
          code: 'NO_VALID_MODELS',
          details: 'Please ensure that the selected models are available and properly configured.'
        },
      }, { status: 400 })
    }

    if (requestResolution.error) {
      return NextResponse.json({
        success: false,
        error: {
          message: requestResolution.error,
          code: 'MODEL_RESOLUTION_ERROR'
        },
      }, { status: 400 })
    }

    // 检查是否为多模型对比模式
    if (requestResolution.resolutions.length > 1) {
      // 多模型对比模式
      return handleComparisonMode(requestResolution.resolutions, providers, body)
    } else {
      // 单模型模式
      return handleSingleMode(requestResolution.resolutions[0], providers, body)
    }
  } catch (error) {
    console.error('Chat API error:', error)
    return NextResponse.json({
      success: false,
      error: {
        message: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
    }, { status: 500 })
  }
}

async function handleSingleMode(modelResolution: any, providers: any[], body: any) {
  if (!modelResolution || !modelResolution.isValid) {
    return NextResponse.json({
      success: false,
      error: {
        message: 'Invalid model specification',
      },
    }, { status: 400 })
  }

  // 构建提供商对象
  const provider = providers.find(p => p.id === modelResolution.providerId)
  if (!provider) {
    return NextResponse.json({
      success: false,
      error: {
        message: 'Provider not found',
        details: `Provider ${modelResolution.providerId} not available`,
        code: 'PROVIDER_NOT_FOUND'
      },
    }, { status: 400 })
  }

  if (!provider.baseUrl || !provider.apiKey) {
    return NextResponse.json({
      success: false,
      error: {
        message: 'Provider configuration incomplete',
        code: 'PROVIDER_CONFIG_INCOMPLETE',
        details: `Missing ${!provider.baseUrl ? 'baseUrl' : ''}${!provider.baseUrl && !provider.apiKey ? ' and ' : ''}${!provider.apiKey ? 'apiKey' : ''}`,
        providerId: provider.id
      },
    }, { status: 400 })
  }

  // 准备请求参数（先按原始消息格式发送，如果失败再转换）
  const requestData = prepareChatRequest(
    modelResolution,
    body.messages,
    body.settings || {
      temperature: body.temperature,
      max_tokens: body.max_tokens,
      stream: body.stream
    }
  )

  if (requestData.stream) {
    // 流式响应
    return handleStreamResponse(requestData, provider, modelResolution)
  } else {
    // 非流式响应
    return handleNormalResponse(requestData, provider, modelResolution)
  }
}

async function handleComparisonMode(modelResolutions: any[], providers: any[], body: any) {
  // 验证所有模型的提供商配置
  for (const resolution of modelResolutions) {
    if (!resolution.isValid) {
      return NextResponse.json({
        success: false,
        error: {
          message: `Invalid model specification: ${resolution.error}`,
          code: 'INVALID_MODEL_SPECIFICATION'
        },
      }, { status: 400 })
    }

    const provider = providers.find(p => p.id === resolution.providerId)
    if (!provider) {
      return NextResponse.json({
        success: false,
        error: {
          message: 'Provider not found',
          details: `Provider ${resolution.providerId} not available`,
          code: 'PROVIDER_NOT_FOUND'
        },
      }, { status: 400 })
    }

    if (!provider.baseUrl || !provider.apiKey) {
      return NextResponse.json({
        success: false,
        error: {
          message: 'Provider configuration incomplete',
          code: 'PROVIDER_CONFIG_INCOMPLETE',
          details: `Missing ${!provider.baseUrl ? 'baseUrl' : ''}${!provider.baseUrl && !provider.apiKey ? ' and ' : ''}${!provider.apiKey ? 'apiKey' : ''}`,
          providerId: provider.id
        },
      }, { status: 400 })
    }
  }

  // 返回对比模式的流式响应
  return handleComparisonStreamResponse(modelResolutions, providers, body)
}

async function handleStreamResponse(requestData: any, provider: any, modelResolution: any) {
  try {
    const chatEndpoint = provider.baseUrl.endsWith('/v1')
      ? `${provider.baseUrl}/chat/completions`
      : `${provider.baseUrl}/v1/chat/completions`

    // 输出请求信息（简化 base64 图片内容）
    console.log('=== Stream Request ===')
    console.log('URL:', chatEndpoint)
    console.log('Model:', modelResolution.modelName)
    console.log('Request Body:', JSON.stringify(simplifyRequestForLogging(requestData), null, 2))
    console.log('======================')

    let response = await fetch(chatEndpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${provider.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestData),
      signal: AbortSignal.timeout(60000), // 60秒超时
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('Provider API error:', errorText)
      
      // 检查是否是模型不支持多模态的错误
      let errorData: any = null
      try {
        errorData = JSON.parse(errorText)
      } catch (e) {
        // 忽略解析错误
      }
      
      const isMultimodalError = errorData?.error?.message?.includes('multimodal') ||
                                errorData?.error?.message?.includes('not a multimodal') ||
                                errorData?.error?.message?.includes('VLM') ||
                                errorData?.error?.message?.includes('Vision Language Model') ||
                                errorData?.error?.message?.includes('text-only') ||
                                errorData?.message?.includes('multimodal') ||
                                errorData?.message?.includes('not a multimodal') ||
                                errorData?.message?.includes('VLM') ||
                                errorData?.message?.includes('Vision Language Model') ||
                                errorData?.message?.includes('text-only') ||
                                errorText.includes('multimodal') ||
                                errorText.includes('not a multimodal') ||
                                errorText.includes('VLM') ||
                                errorText.includes('Vision Language Model') ||
                                errorText.includes('text-only')
      
      // 如果是多模态错误且消息包含图片，尝试转换为纯文本重试
      if (isMultimodalError && hasMultimodalContent(requestData.messages)) {
        console.warn('Model does not support multimodal, retrying with text-only format')
        const textOnlyMessages = convertMultimodalToText(requestData.messages)
        const retryRequestData = {
          ...requestData,
          messages: textOnlyMessages
        }
        
        // 重试请求
        const retryResponse = await fetch(chatEndpoint, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${provider.apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(retryRequestData),
          signal: AbortSignal.timeout(60000),
        })
        
        if (!retryResponse.ok) {
          const retryErrorText = await retryResponse.text()
          console.error('Provider API error after retry:', retryErrorText)
          throw new Error(`Provider API error: ${retryResponse.status} ${retryResponse.statusText}`)
        }
        
        // 使用重试的响应继续处理
        if (!retryResponse.body) {
          throw new Error('No response body from provider')
        }
        
        // 更新 response 为重试的响应
        response = retryResponse
      } else {
        throw new Error(`Provider API error: ${response.status} ${response.statusText}`)
      }
    }

    if (!response.body) {
      throw new Error('No response body from provider')
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    const encoder = new TextEncoder()

    // Track if this provider has completed to avoid sending data after completion
    let isProviderCompleted = false

    return new Response(
      new ReadableStream({
        async start(controller) {
          let controllerClosed = false
          try {
            while (true) {
              const { done, value } = await reader.read()
              if (done) break

              const chunk = decoder.decode(value, { stream: true })
              const lines = chunk.split('\n')

              for (const line of lines) {
                if (line.trim() === '') continue
                if (line.trim() === 'data: [DONE]') {
                  controller.close()
                  controllerClosed = true
                  return
                }

                if (line.startsWith('data: ')) {
                  try {
                    const jsonStr = line.slice(6)
                    const data = JSON.parse(jsonStr)

                    // 从 OpenAI 格式中提取内容和状态
                    const choice = data.choices?.[0]
                    const content = choice?.delta?.content || ''
                    const isComplete = choice?.finish_reason === 'stop' || choice?.finish_reason === 'length'

                    // 如果 provider 已经完成，跳过后续所有数据
                    if (isProviderCompleted) {
                      return
                    }

                    const streamResponse = formatStreamChunk(data, modelResolution)

                    controller.enqueue(
                      encoder.encode(`data: ${JSON.stringify(streamResponse)}\n\n`)
                    )

                    // 标记 provider 为已完成
                    if (isComplete) {
                      isProviderCompleted = true
                    }
                  } catch (parseError) {
                    console.warn('Failed to parse SSE chunk:', parseError)
                  }
                }
              }
            }
          } catch (error) {
            console.error('Stream processing error:', error)
            const errorChunk: StreamChunk = {
              error: error instanceof Error ? error.message : 'Stream error',
              providerId: provider.id,
            }
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify(errorChunk)}\n\n`)
            )
          } finally {
            if (!controllerClosed) {
              controller.close()
            }
          }
        },
      }),
      {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        },
      }
    )
  } catch (error) {
    console.error('Stream response error:', error)
    return NextResponse.json({
      success: false,
      error: {
        message: 'Failed to start stream',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
    }, { status: 500 })
  }
}

async function handleNormalResponse(requestData: any, provider: any, modelResolution: any) {
  try {
    const chatEndpoint = provider.baseUrl.endsWith('/v1')
      ? `${provider.baseUrl}/chat/completions`
      : `${provider.baseUrl}/v1/chat/completions`

    // 输出请求信息（简化 base64 图片内容）
    console.log('=== Normal Request ===')
    console.log('URL:', chatEndpoint)
    console.log('Model:', modelResolution.modelName)
    console.log('Request Body:', JSON.stringify(simplifyRequestForLogging(requestData), null, 2))
    console.log('======================')

    let response = await fetch(chatEndpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${provider.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestData),
      signal: AbortSignal.timeout(60000), // 60秒超时
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('Provider API error:', errorText)
      
      // 检查是否是模型不支持多模态的错误
      let errorData: any = null
      try {
        errorData = JSON.parse(errorText)
      } catch (e) {
        // 忽略解析错误
      }
      
      const isMultimodalError = errorData?.error?.message?.includes('multimodal') ||
                                errorData?.error?.message?.includes('not a multimodal') ||
                                errorData?.error?.message?.includes('VLM') ||
                                errorData?.error?.message?.includes('Vision Language Model') ||
                                errorData?.error?.message?.includes('text-only') ||
                                errorData?.message?.includes('multimodal') ||
                                errorData?.message?.includes('not a multimodal') ||
                                errorData?.message?.includes('VLM') ||
                                errorData?.message?.includes('Vision Language Model') ||
                                errorData?.message?.includes('text-only') ||
                                errorText.includes('multimodal') ||
                                errorText.includes('not a multimodal') ||
                                errorText.includes('VLM') ||
                                errorText.includes('Vision Language Model') ||
                                errorText.includes('text-only')
      
      // 如果是多模态错误且消息包含图片，尝试转换为纯文本重试
      if (isMultimodalError && hasMultimodalContent(requestData.messages)) {
        console.warn('Model does not support multimodal, retrying with text-only format')
        const textOnlyMessages = convertMultimodalToText(requestData.messages)
        const retryRequestData = {
          ...requestData,
          messages: textOnlyMessages
        }
        
        // 重试请求
        const retryResponse = await fetch(chatEndpoint, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${provider.apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(retryRequestData),
          signal: AbortSignal.timeout(60000),
        })
        
        if (!retryResponse.ok) {
          const retryErrorText = await retryResponse.text()
          console.error('Provider API error after retry:', retryErrorText)
          throw new Error(`Provider API error: ${retryResponse.status} ${retryResponse.statusText}`)
        }
        
        // 使用重试的响应继续处理
        response = retryResponse
      } else {
        throw new Error(`Provider API error: ${response.status} ${response.statusText}`)
      }
    }

    const data = await response.json()

    return NextResponse.json(formatChatResponse(data, modelResolution))
  } catch (error) {
    console.error('Normal response error:', error)
    return NextResponse.json({
      success: false,
      error: {
        message: 'Failed to get response',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
    }, { status: 500 })
  }
}

async function handleComparisonStreamResponse(modelResolutions: any[], providers: any[], body: any) {
  const encoder = new TextEncoder()
  const completedModels = new Set<string>()  // 改为使用 modelId 来区分

  return new Response(
    new ReadableStream({
      async start(controller) {
        try {
          // 为每个模型启动并行的流式请求
          const streamPromises = modelResolutions.map(async (modelResolution) => {
            const provider = providers.find(p => p.id === modelResolution.providerId)
            if (!provider) return

            // 准备请求参数（先按原始消息格式发送，如果失败再转换）
            const requestData = prepareChatRequest(
              modelResolution,
              body.messages,
              body.settings || {
                temperature: body.temperature,
                max_tokens: body.max_tokens,
                stream: true
              }
            )

            const chatEndpoint = provider.baseUrl.endsWith('/v1')
              ? `${provider.baseUrl}/chat/completions`
              : `${provider.baseUrl}/v1/chat/completions`

            // 输出请求信息（简化 base64 图片内容）
            console.log(`=== Comparison Request (${modelResolution.modelName}) ===`)
            console.log('URL:', chatEndpoint)
            console.log('Request Body:', JSON.stringify(simplifyRequestForLogging(requestData), null, 2))
            console.log('===========================================')

            try {
              let response = await fetch(chatEndpoint, {
                method: 'POST',
                headers: {
                  'Authorization': `Bearer ${provider.apiKey}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify(requestData),
                signal: AbortSignal.timeout(60000),
              })

              if (!response.ok) {
                const errorText = await response.text()
                console.error(`Provider ${provider.id} API error:`, errorText)
                
                // 检查是否是模型不支持多模态的错误
                let errorData: any = null
                try {
                  errorData = JSON.parse(errorText)
                } catch (e) {
                  // 忽略解析错误
                }
                
                const isMultimodalError = errorData?.error?.message?.includes('multimodal') ||
                                          errorData?.error?.message?.includes('not a multimodal') ||
                                          errorData?.error?.message?.includes('VLM') ||
                                          errorData?.error?.message?.includes('Vision Language Model') ||
                                          errorData?.error?.message?.includes('text-only') ||
                                          errorData?.message?.includes('multimodal') ||
                                          errorData?.message?.includes('not a multimodal') ||
                                          errorData?.message?.includes('VLM') ||
                                          errorData?.message?.includes('Vision Language Model') ||
                                          errorData?.message?.includes('text-only') ||
                                          errorText.includes('multimodal') ||
                                          errorText.includes('not a multimodal') ||
                                          errorText.includes('VLM') ||
                                          errorText.includes('Vision Language Model') ||
                                          errorText.includes('text-only')
                
                // 如果是多模态错误且消息包含图片，尝试转换为纯文本重试
                if (isMultimodalError && hasMultimodalContent(requestData.messages)) {
                  console.warn(`Model ${modelResolution.modelName} does not support multimodal, retrying with text-only format`)
                  const textOnlyMessages = convertMultimodalToText(requestData.messages)
                  const retryRequestData = {
                    ...requestData,
                    messages: textOnlyMessages
                  }
                  
                  // 重试请求
                  const retryResponse = await fetch(chatEndpoint, {
                    method: 'POST',
                    headers: {
                      'Authorization': `Bearer ${provider.apiKey}`,
                      'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(retryRequestData),
                    signal: AbortSignal.timeout(60000),
                  })
                  
                  if (!retryResponse.ok || !retryResponse.body) {
                    const retryErrorText = await retryResponse.text()
                    console.error(`Provider ${provider.id} API error after retry:`, retryErrorText)
                    throw new Error(`Provider ${provider.id} error: ${retryResponse.status}`)
                  }
                  
                  // 使用重试的响应继续处理
                  response = retryResponse
                } else {
                  throw new Error(`Provider ${provider.id} error: ${response.status}`)
                }
              }
              
              if (!response.body) {
                throw new Error(`Provider ${provider.id} error: No response body`)
              }

              const reader = response.body.getReader()
              const decoder = new TextDecoder()

              while (true) {
                const { done, value } = await reader.read()
                if (done) break

                const chunk = decoder.decode(value, { stream: true })
                const lines = chunk.split('\n')

                for (const line of lines) {
                  if (line.trim() === '') continue
                  if (line.trim() === 'data: [DONE]') {
                    return
                  }

                  if (line.startsWith('data: ')) {
                    try {
                      const jsonStr = line.slice(6)
                      const data = JSON.parse(jsonStr)
                      const streamResponse = formatStreamChunk(data, modelResolution)

                      // 发送有内容的响应，或者完成消息（即使内容为空）
                      if ((streamResponse.content && streamResponse.content.trim().length > 0) || streamResponse.isComplete) {
                        controller.enqueue(
                          encoder.encode(`data: ${JSON.stringify(streamResponse)}\n\n`)
                        )
                      }

                      // 检查是否完成，使用 modelId 来区分不同的模型
                      if (streamResponse.isComplete && streamResponse.modelId) {
                        completedModels.add(streamResponse.modelId)
                      }
                    } catch (parseError) {
                      console.warn('Failed to parse SSE chunk:', parseError)
                    }
                  }
                }
              }
            } catch (error) {
              console.error(`Provider ${provider.id} error:`, error)
              const errorChunk = {
                error: error instanceof Error ? error.message : 'Stream error',
                providerId: provider.id,
                providerName: provider.name,
                model: modelResolution.modelName,
                modelId: modelResolution.modelId,
                content: '',
                isComplete: true
              }
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify(errorChunk)}\n\n`)
              )
            }
          })

          // 等待所有流完成
          await Promise.all(streamPromises)

          // 发送完成信号
          controller.enqueue(encoder.encode('data: [DONE]\n\n'))
        } catch (error) {
          console.error('Comparison stream error:', error)
          const errorChunk = {
            error: error instanceof Error ? error.message : 'Stream error',
            content: '',
            isComplete: true
          }
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(errorChunk)}\n\n`)
          )
        } finally {
          controller.close()
        }
      },
    }),
    {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    }
  )
}

// 处理 OPTIONS 请求（CORS）
export async function OPTIONS() {
  return new Response(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  })
}