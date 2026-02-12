import { NextRequest } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const { baseUrl, apiKey } = await request.json()

    if (!baseUrl || !apiKey) {
      return new Response(
        JSON.stringify({ error: 'baseUrl and apiKey are required' }),
        { status: 400 }
      )
    }

    // Detect provider type based on base URL
    let modelsEndpoint = '/models'
    let headers = {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    }

    // Special handling for different providers
    if (baseUrl.includes('anthropic.com')) {
      // Anthropic uses a different endpoint structure
      modelsEndpoint = '/v1/messages'
    } else if (baseUrl.includes('generativelanguage.googleapis.com')) {
      // Google AI uses a different format
      modelsEndpoint = '/models?key=' + apiKey
      headers = { 'Content-Type': 'application/json' } as any
    }

    // Try to fetch models from the provider
    const response = await fetch(`${baseUrl}${modelsEndpoint}`, {
      method: baseUrl.includes('anthropic.com') ? 'POST' : 'GET',
      headers,
      // For Anthropic, we need a minimal message to get available models
      ...(baseUrl.includes('anthropic.com') && {
        body: JSON.stringify({
          model: "claude-3-haiku-20240307",
          max_tokens: 1,
          messages: [{ role: "user", content: "test" }]
        })
      })
    })

    if (!response.ok) {
      console.error('Provider API error:', response.status, response.statusText)
      return new Response(
        JSON.stringify({
          error: 'Failed to fetch models from provider',
          details: `${response.status}: ${response.statusText}`
        }),
        { status: 400 }
      )
    }

    let models: string[] = []

    if (baseUrl.includes('anthropic.com')) {
      // For Anthropic, return known Claude models
      models = [
        'claude-3-opus-20240229',
        'claude-3-sonnet-20240229',
        'claude-3-haiku-20240307',
        'claude-2.1',
        'claude-2.0',
        'claude-instant-1.2'
      ]
    } else if (baseUrl.includes('generativelanguage.googleapis.com')) {
      // For Google AI, parse the response differently
      const data = await response.json()
      if (data.models) {
        models = data.models
          .filter((model: any) => model.name && model.supportedGenerationMethods?.includes('generateContent'))
          .map((model: any) => model.name.split('/').pop())
          .sort()
      }
    } else {
      // For OpenAI-compatible providers
      const data = await response.json()
      if (data.data) {
        models = data.data.map((model: any) => model.id).sort()
      }
    }

    // If no models found, return common models based on provider
    if (models.length === 0) {
      if (baseUrl.includes('openai.com')) {
        models = ['gpt-4', 'gpt-4-turbo', 'gpt-3.5-turbo', 'gpt-3.5-turbo-16k']
      } else if (baseUrl.includes('anthropic.com')) {
        models = ['claude-3-opus-20240229', 'claude-3-sonnet-20240229', 'claude-3-haiku-20240307']
      } else {
        // Generic OpenAI-compatible
        models = []
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        models,
        provider: baseUrl,
      }),
      { status: 200 }
    )

  } catch (error) {
    console.error('Fetch models error:', error)
    return new Response(
      JSON.stringify({
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      }),
      { status: 500 }
    )
  }
}