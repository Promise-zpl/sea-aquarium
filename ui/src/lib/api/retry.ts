import { ExternalServiceError } from './error-handler'

export interface RetryOptions {
  maxRetries?: number
  baseDelay?: number
  maxDelay?: number
  backoffFactor?: number
  retryableErrors?: string[]
  onRetry?: (attempt: number, error: Error) => void
}

export const defaultRetryOptions: Required<RetryOptions> = {
  maxRetries: 3,
  baseDelay: 1000,
  maxDelay: 10000,
  backoffFactor: 2,
  retryableErrors: [
    'ECONNRESET',
    'ECONNREFUSED',
    'ETIMEDOUT',
    'ENOTFOUND',
    'EAI_AGAIN',
    'network error',
    'timeout',
    'rate limit',
    'too many requests',
  ],
  onRetry: () => {},
}

export async function retryRequest<T>(
  requestFn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const opts = { ...defaultRetryOptions, ...options }
  let lastError: Error

  for (let attempt = 0; attempt <= opts.maxRetries; attempt++) {
    try {
      return await requestFn()
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error))

      // 如果是最后一次尝试，直接抛出错误
      if (attempt === opts.maxRetries) {
        throw lastError
      }

      // 检查是否是可重试的错误
      if (!isRetryableError(lastError, opts.retryableErrors)) {
        throw lastError
      }

      // 计算延迟时间（指数退避）
      const delay = Math.min(
        opts.baseDelay * Math.pow(opts.backoffFactor, attempt),
        opts.maxDelay
      )

      // 添加随机抖动，避免雷群效应
      const jitter = Math.random() * 0.3 * delay
      const finalDelay = delay + jitter

      console.warn(`Request failed (attempt ${attempt + 1}/${opts.maxRetries + 1}), retrying in ${Math.round(finalDelay)}ms:`, lastError.message)

      // 调用重试回调
      opts.onRetry(attempt + 1, lastError)

      // 等待后重试
      await sleep(finalDelay)
    }
  }

  throw lastError!
}

export function isRetryableError(error: Error, retryableErrors: string[]): boolean {
  const errorMessage = error.message.toLowerCase()

  // 检查错误消息是否包含可重试的错误类型
  return retryableErrors.some(retryableError =>
    errorMessage.includes(retryableError.toLowerCase())
  )
}

export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

export async function fetchWithRetry(
  url: string,
  options: RequestInit = {},
  retryOptions: RetryOptions = {}
): Promise<Response> {
  return retryRequest(async () => {
    const response = await fetch(url, {
      ...options,
      signal: AbortSignal.timeout(30000), // 30秒超时
    })

    if (!response.ok) {
      // 对于某些HTTP状态码，不进行重试
      const noRetryStatuses = [400, 401, 403, 404, 422]
      if (noRetryStatuses.includes(response.status)) {
        throw new ExternalServiceError(
          'HTTP',
          `HTTP ${response.status}: ${response.statusText}`
        )
      }

      // 对于服务器错误和网络错误，可以进行重试
      throw new ExternalServiceError(
        'HTTP',
        `HTTP ${response.status}: ${response.statusText}`
      )
    }

    return response
  }, retryOptions)
}

export class CircuitBreaker {
  private failureCount = 0
  private lastFailureTime = 0
  private state: 'CLOSED' | 'OPEN' | 'HALF_OPEN' = 'CLOSED'

  constructor(
    private options: {
      failureThreshold?: number
      recoveryTimeout?: number
      monitoringPeriod?: number
    } = {}
  ) {
    this.options = {
      failureThreshold: 5,
      recoveryTimeout: 60000, // 1分钟
      monitoringPeriod: 10000, // 10秒
      ...options,
    }
  }

  async execute<T>(requestFn: () => Promise<T>): Promise<T> {
    if (this.state === 'OPEN') {
      if (Date.now() - this.lastFailureTime > this.options.recoveryTimeout!) {
        this.state = 'HALF_OPEN'
        console.log('Circuit breaker moving to HALF_OPEN state')
      } else {
        throw new ExternalServiceError('Circuit breaker', 'Circuit breaker is OPEN')
      }
    }

    try {
      const result = await requestFn()
      this.onSuccess()
      return result
    } catch (error) {
      this.onFailure()
      throw error
    }
  }

  private onSuccess() {
    this.failureCount = 0
    this.state = 'CLOSED'
  }

  private onFailure() {
    this.failureCount++
    this.lastFailureTime = Date.now()

    if (this.failureCount >= this.options.failureThreshold!) {
      this.state = 'OPEN'
      console.warn(`Circuit breaker opened after ${this.failureCount} failures`)
    }
  }

  getState() {
    return {
      state: this.state,
      failureCount: this.failureCount,
      lastFailureTime: this.lastFailureTime,
    }
  }

  reset() {
    this.failureCount = 0
    this.state = 'CLOSED'
    this.lastFailureTime = 0
  }
}

// 创建全局熔断器实例
export const globalCircuitBreaker = new CircuitBreaker()