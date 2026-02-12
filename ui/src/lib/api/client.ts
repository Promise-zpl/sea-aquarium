import { fetchWithRetry, CircuitBreaker } from './retry'
import { ExternalServiceError, handleAPIError } from './error-handler'

export interface RequestOptions extends RequestInit {
  timeout?: number
  retries?: number
  circuitBreaker?: CircuitBreaker
}

export class APIClient {
  private baseURL: string
  private defaultHeaders: Record<string, string>
  private circuitBreaker: CircuitBreaker

  constructor(
    baseURL: string,
    defaultHeaders: Record<string, string> = {},
    circuitBreaker?: CircuitBreaker
  ) {
    this.baseURL = baseURL.replace(/\/$/, '') // 移除末尾斜杠
    this.defaultHeaders = {
      'Content-Type': 'application/json',
      ...defaultHeaders,
    }
    this.circuitBreaker = circuitBreaker || new CircuitBreaker()
  }

  private async request<T>(
    path: string,
    options: RequestOptions = {}
  ): Promise<T> {
    const url = `${this.baseURL}${path}`
    const {
      timeout = 30000,
      retries = 3,
      circuitBreaker = this.circuitBreaker,
      ...fetchOptions
    } = options || {}

    return circuitBreaker.execute(async () => {
      const response = await fetchWithRetry(
        url,
        {
          ...fetchOptions,
          headers: {
            ...this.defaultHeaders,
            ...fetchOptions.headers,
          },
        },
        {
          maxRetries: retries,
          baseDelay: 1000,
          maxDelay: 10000,
          onRetry: (attempt, error) => {
            console.warn(`API request to ${url} failed (attempt ${attempt}):`, error.message)
          },
        }
      )

      if (!response.ok) {
        let errorMessage = `HTTP ${response.status}: ${response.statusText}`

        try {
          const errorBody = await response.json()
          if (errorBody.error?.message) {
            errorMessage = errorBody.error.message
          }
        } catch {
          // 如果无法解析错误响应，使用默认错误消息
        }

        throw new ExternalServiceError('API', errorMessage)
      }

      // 处理空响应
      const contentType = response.headers.get('content-type')
      if (contentType && contentType.includes('application/json')) {
        return response.json()
      }

      return response.text() as unknown as T
    })
  }

  async get<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>(path, { ...options, method: 'GET' })
  }

  async post<T>(path: string, data?: any, options?: RequestOptions): Promise<T> {
    return this.request<T>(path, {
      ...options,
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    })
  }

  async put<T>(path: string, data?: any, options?: RequestOptions): Promise<T> {
    return this.request<T>(path, {
      ...options,
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    })
  }

  async patch<T>(path: string, data?: any, options?: RequestOptions): Promise<T> {
    return this.request<T>(path, {
      ...options,
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    })
  }

  async delete<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>(path, { ...options, method: 'DELETE' })
  }

  // 流式请求支持
  async stream(
    path: string,
    data?: any,
    options?: RequestOptions
  ): Promise<ReadableStream> {
    const url = `${this.baseURL}${path}`
    const {
      timeout = 60000,
      retries = 3,
      circuitBreaker = this.circuitBreaker,
      ...fetchOptions
    } = options || {}

    return circuitBreaker.execute(async () => {
      const response = await fetchWithRetry(
        url,
        {
          ...fetchOptions,
          method: 'POST',
          headers: {
            ...this.defaultHeaders,
            ...fetchOptions.headers,
          },
          body: data ? JSON.stringify(data) : undefined,
        },
        {
          maxRetries: retries,
          baseDelay: 1000,
          maxDelay: 10000,
        }
      )

      if (!response.ok) {
        let errorMessage = `HTTP ${response.status}: ${response.statusText}`

        try {
          const errorBody = await response.json()
          if (errorBody.error?.message) {
            errorMessage = errorBody.error.message
          }
        } catch {
          // 如果无法解析错误响应，使用默认错误消息
        }

        throw new ExternalServiceError('API', errorMessage)
      }

      if (!response.body) {
        throw new ExternalServiceError('API', 'No response body')
      }

      return response.body
    })
  }

  // 设置默认请求头
  setDefaultHeader(key: string, value: string): void {
    this.defaultHeaders[key] = value
  }

  // 移除默认请求头
  removeDefaultHeader(key: string): void {
    delete this.defaultHeaders[key]
  }

  // 获取熔断器状态
  getCircuitBreakerState() {
    return this.circuitBreaker.getState()
  }

  // 重置熔断器
  resetCircuitBreaker(): void {
    this.circuitBreaker.reset()
  }
}

// 创建通用的API客户端实例
export const apiClient = new APIClient('/api')

// Provider API客户端
export const providerClient = new APIClient('/api/providers')

// Chat API客户端
export const chatClient = new APIClient('/api/chat')

// Models API客户端
export const modelsClient = new APIClient('/api/models')