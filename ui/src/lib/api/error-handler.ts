import { NextResponse } from 'next/server'
import { ApiResponse } from '@/types'

export class APIError extends Error {
  public statusCode: number
  public code?: string
  public details?: any

  constructor(message: string, statusCode: number = 500, code?: string, details?: any) {
    super(message)
    this.name = 'APIError'
    this.statusCode = statusCode
    this.code = code
    this.details = details
  }
}

export class ValidationError extends APIError {
  constructor(message: string, details?: any) {
    super(message, 400, 'VALIDATION_ERROR', details)
    this.name = 'ValidationError'
  }
}

export class NotFoundError extends APIError {
  constructor(resource: string, id?: string) {
    const message = id ? `${resource} not found: ${id}` : `${resource} not found`
    super(message, 404, 'NOT_FOUND')
    this.name = 'NotFoundError'
  }
}

export class AuthenticationError extends APIError {
  constructor(message: string = 'Authentication failed') {
    super(message, 401, 'AUTHENTICATION_ERROR')
    this.name = 'AuthenticationError'
  }
}

export class PermissionError extends APIError {
  constructor(message: string = 'Permission denied') {
    super(message, 403, 'PERMISSION_ERROR')
    this.name = 'PermissionError'
  }
}

export class RateLimitError extends APIError {
  constructor(message: string = 'Rate limit exceeded') {
    super(message, 429, 'RATE_LIMIT_ERROR')
    this.name = 'RateLimitError'
  }
}

export class ExternalServiceError extends APIError {
  constructor(service: string, message?: string) {
    super(
      message || `External service error: ${service}`,
      502,
      'EXTERNAL_SERVICE_ERROR',
      { service }
    )
    this.name = 'ExternalServiceError'
  }
}

export function handleAPIError(error: unknown): NextResponse<ApiResponse> {
  console.error('API Error:', error)

  if (error instanceof APIError) {
    return NextResponse.json({
      success: false,
      error: {
        message: error.message,
        code: error.code,
        details: error.details,
      },
    }, { status: error.statusCode })
  }

  if (error instanceof Error) {
    // 处理特定类型的错误
    if (error.message.includes('timeout')) {
      return NextResponse.json({
        success: false,
        error: {
          message: 'Request timeout',
          code: 'TIMEOUT_ERROR',
          details: error.message,
        },
      }, { status: 408 })
    }

    if (error.message.includes('network') || error.message.includes('fetch')) {
      return NextResponse.json({
        success: false,
        error: {
          message: 'Network error',
          code: 'NETWORK_ERROR',
          details: error.message,
        },
      }, { status: 503 })
    }

    // 通用错误
    return NextResponse.json({
      success: false,
      error: {
        message: 'Internal server error',
        code: 'INTERNAL_ERROR',
        details: error.message,
      },
    }, { status: 500 })
  }

  // 未知错误
  return NextResponse.json({
    success: false,
    error: {
      message: 'Unknown error occurred',
      code: 'UNKNOWN_ERROR',
    },
  }, { status: 500 })
}

export function asyncHandler<T>(
  handler: () => Promise<T>
): Promise<T | NextResponse<ApiResponse>> {
  return handler().catch(handleAPIError)
}

export function validateRequired(data: any, fields: string[]): void {
  const missing = fields.filter(field => !data[field])
  if (missing.length > 0) {
    throw new ValidationError(
      `Missing required fields: ${missing.join(', ')}`,
      { missing }
    )
  }
}

export function validateOptionalString(
  value: any,
  fieldName: string,
  minLength: number = 0,
  maxLength: number = 1000
): string | undefined {
  if (value === undefined || value === null) {
    return undefined
  }

  if (typeof value !== 'string') {
    throw new ValidationError(
      `${fieldName} must be a string`,
      { fieldName, value }
    )
  }

  if (value.length < minLength) {
    throw new ValidationError(
      `${fieldName} must be at least ${minLength} characters long`,
      { fieldName, minLength }
    )
  }

  if (value.length > maxLength) {
    throw new ValidationError(
      `${fieldName} must not exceed ${maxLength} characters`,
      { fieldName, maxLength }
    )
  }

  return value
}

export function validateEnum<T>(
  value: any,
  enumValues: T[],
  fieldName: string
): T {
  if (!enumValues.includes(value)) {
    throw new ValidationError(
      `${fieldName} must be one of: ${enumValues.join(', ')}`,
      { fieldName, value, allowedValues: enumValues }
    )
  }
  return value
}

export function validateRange(
  value: any,
  fieldName: string,
  min: number,
  max: number
): number {
  const num = Number(value)
  if (isNaN(num)) {
    throw new ValidationError(
      `${fieldName} must be a number`,
      { fieldName, value }
    )
  }

  if (num < min || num > max) {
    throw new ValidationError(
      `${fieldName} must be between ${min} and ${max}`,
      { fieldName, value, min, max }
    )
  }

  return num
}

export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

export function validateURL(url: string): boolean {
  try {
    new URL(url)
    return true
  } catch {
    return false
  }
}