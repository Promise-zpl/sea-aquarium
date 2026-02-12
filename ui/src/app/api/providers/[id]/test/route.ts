import { NextRequest, NextResponse } from 'next/server'
import { ProviderStorage } from '@/lib/storage/provider-storage'
import { Provider } from '@/types/provider'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id?: string }> }
) {
  const requestId = `test_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  
  try {
    const { id } = await params
    console.log(`[${requestId}] 🔍 Starting provider test request`)
    console.log(`[${requestId}] 📋 Provider ID: ${id}`)

    if (!id) {
      console.error(`[${requestId}] ❌ Provider ID is required`)
      return NextResponse.json(
        { error: 'Provider ID is required' },
        { status: 400 }
      )
    }

    // Try to get provider from request body first (client-side storage)
    // This is necessary because server-side API routes can't access client-side storage
    let provider: Provider | null = null
    let providerSource = 'unknown'
    
    try {
      const body = await request.json()
      console.log(`[${requestId}] 📦 Request body received:`, {
        hasProvider: !!(body && body.provider),
        providerId: body?.provider?.id,
      })
      
      if (body && body.provider && body.provider.id === id) {
        provider = body.provider as Provider
        providerSource = 'request body'
        console.log(`[${requestId}] ✅ Provider found in request body`)
      }
    } catch (error) {
      // Request body might be empty or invalid, continue to try storage
      console.log(`[${requestId}] ⚠️  No provider in request body, trying storage...`)
    }

    // If not in request body, try to get from storage (may return null on server-side)
    if (!provider) {
      console.log(`[${requestId}] 🔄 Attempting to get provider from storage...`)
      const providerStorage = new ProviderStorage()
      provider = await providerStorage.getProvider(id)
      if (provider) {
        providerSource = 'storage'
        console.log(`[${requestId}] ✅ Provider found in storage`)
      } else {
        console.log(`[${requestId}] ⚠️  Provider not found in storage`)
      }
    }

    if (!provider) {
      console.error(`[${requestId}] ❌ Provider not found (ID: ${id})`)
      return NextResponse.json(
        { error: 'Provider not found' },
        { status: 404 }
      )
    }

    console.log(`[${requestId}] 📝 Provider details:`, {
      id: provider.id,
      name: provider.name,
      baseUrl: provider.baseUrl,
      hasApiKey: !!provider.apiKey,
      apiKeyLength: provider.apiKey?.length || 0,
      apiKeyPrefix: provider.apiKey ? `${provider.apiKey.substring(0, 8)}...` : 'N/A',
      modelsCount: provider.models?.length || 0,
      enabled: provider.enabled,
      source: providerSource,
    })

    if (!provider.apiKey) {
      console.error(`[${requestId}] ❌ API key is not configured for provider: ${provider.name}`)
      return NextResponse.json(
        { error: 'API key is not configured' },
        { status: 400 }
      )
    }

    // Test the provider connection by trying to fetch models
    console.log(`[${requestId}] 🚀 Starting connection test...`)
    
    try {
      let modelsEndpoint = '/models'
      let headers: Record<string, string> = {
        'Authorization': `Bearer ${provider.apiKey}`,
        'Content-Type': 'application/json',
      }
      let method = 'GET'
      let requestBody: string | undefined

      // Special handling for different providers
      if (provider.baseUrl.includes('anthropic.com')) {
        modelsEndpoint = '/v1/messages'
        method = 'POST'
        requestBody = JSON.stringify({
          model: "claude-3-haiku-20240307",
          max_tokens: 1,
          messages: [{ role: "user", content: "test" }]
        })
        console.log(`[${requestId}] 🔧 Detected Anthropic provider, using POST method`)
      } else if (provider.baseUrl.includes('generativelanguage.googleapis.com')) {
        modelsEndpoint = '/models?key=' + provider.apiKey
        headers = { 'Content-Type': 'application/json' } as any
        console.log(`[${requestId}] 🔧 Detected Google AI provider, using API key in URL`)
      } else {
        console.log(`[${requestId}] 🔧 Using standard OpenAI-compatible endpoint`)
      }

      const testUrl = `${provider.baseUrl}${modelsEndpoint}`
      console.log(`[${requestId}] 🌐 Test URL: ${testUrl}`)
      console.log(`[${requestId}] 📤 Request method: ${method}`)
      console.log(`[${requestId}] 📋 Request headers:`, {
        ...headers,
        Authorization: headers.Authorization ? `${headers.Authorization.substring(0, 20)}...` : 'N/A',
      })
      if (requestBody) {
        console.log(`[${requestId}] 📦 Request body: ${requestBody}`)
      }

      const startTime = Date.now()
      const response = await fetch(testUrl, {
        method,
        headers,
        ...(requestBody && { body: requestBody }),
      })
      const duration = Date.now() - startTime

      console.log(`[${requestId}] ⏱️  Request duration: ${duration}ms`)
      console.log(`[${requestId}] 📥 Response status: ${response.status} ${response.statusText}`)
      console.log(`[${requestId}] 📋 Response headers:`, Object.fromEntries(response.headers.entries()))

      let responseBody: any = null
      try {
        const text = await response.text()
        console.log(`[${requestId}] 📄 Response body (first 500 chars):`, text.substring(0, 500))
        try {
          responseBody = JSON.parse(text)
          console.log(`[${requestId}] 📄 Parsed response body:`, JSON.stringify(responseBody).substring(0, 500))
        } catch {
          console.log(`[${requestId}] ⚠️  Response body is not valid JSON`)
        }
      } catch (error) {
        console.error(`[${requestId}] ❌ Failed to read response body:`, error)
      }

      if (response.ok) {
        console.log(`[${requestId}] ✅ Connection test successful!`)
        return NextResponse.json({
          success: true,
          message: 'Connection test successful'
        })
      } else {
        console.error(`[${requestId}] ❌ Connection test failed: ${response.status} ${response.statusText}`)
        return NextResponse.json({
          success: false,
          error: `Connection failed: ${response.status} ${response.statusText}`,
          details: responseBody || 'No additional details'
        }, { status: 400 })
      }
    } catch (error) {
      console.error(`[${requestId}] ❌ Connection test error:`, error)
      console.error(`[${requestId}] ❌ Error stack:`, error instanceof Error ? error.stack : 'No stack trace')
      return NextResponse.json({
        success: false,
        error: error instanceof Error ? error.message : 'Connection test failed'
      }, { status: 400 })
    }

  } catch (error) {
    console.error(`[${requestId}] ❌ Provider test error:`, error)
    console.error(`[${requestId}] ❌ Error stack:`, error instanceof Error ? error.stack : 'No stack trace')
    return NextResponse.json({
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}