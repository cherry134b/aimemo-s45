// lib/ai/errors.ts
// AI 서비스 에러 정의 및 처리
// Gemini API 호출 시 발생할 수 있는 다양한 에러 타입을 정의
// 에러 핸들링의 일관성과 디버깅 용이성을 위해 존재

/**
 * Gemini API 에러 타입 열거형
 */
export enum GeminiErrorType {
  API_KEY_INVALID = 'API_KEY_INVALID',
  QUOTA_EXCEEDED = 'QUOTA_EXCEEDED',
  TIMEOUT = 'TIMEOUT',
  CONTENT_FILTERED = 'CONTENT_FILTERED',
  NETWORK_ERROR = 'NETWORK_ERROR',
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
  INVALID_REQUEST = 'INVALID_REQUEST',
  UNKNOWN = 'UNKNOWN'
}

/**
 * Gemini API 커스텀 에러 클래스
 */
export class GeminiError extends Error {
  constructor(
    public type: GeminiErrorType,
    message: string,
    public originalError?: unknown,
    public statusCode?: number
  ) {
    super(message)
    this.name = 'GeminiError'
  }
}

/**
 * 에러 타입 판별 함수
 */
export function getGeminiErrorType(error: unknown): GeminiErrorType {
  if (!error) return GeminiErrorType.UNKNOWN

  const errorObj = error as Record<string, unknown>
  const message = (errorObj.message as string)?.toLowerCase() || ''
  const statusCode = errorObj.status || errorObj.statusCode

  // HTTP 상태 코드 기반 판별
  if (typeof statusCode === 'number') {
    if (statusCode === 401) return GeminiErrorType.API_KEY_INVALID
    if (statusCode === 429) return GeminiErrorType.RATE_LIMIT_EXCEEDED
    if (statusCode === 400) return GeminiErrorType.INVALID_REQUEST
    if (statusCode >= 500) return GeminiErrorType.NETWORK_ERROR
  }

  // 메시지 기반 판별
  if (message.includes('quota') || message.includes('limit')) {
    return GeminiErrorType.QUOTA_EXCEEDED
  }
  if (message.includes('timeout') || message.includes('request timeout')) {
    return GeminiErrorType.TIMEOUT
  }
  if (message.includes('filtered') || message.includes('safety')) {
    return GeminiErrorType.CONTENT_FILTERED
  }
  if (message.includes('network') || message.includes('connection')) {
    return GeminiErrorType.NETWORK_ERROR
  }

  return GeminiErrorType.UNKNOWN
}

/**
 * 재시도 가능한 에러인지 판별
 */
export function isRetryableError(error: unknown): boolean {
  const errorType = getGeminiErrorType(error)
  
  const retryableTypes = [
    GeminiErrorType.NETWORK_ERROR,
    GeminiErrorType.TIMEOUT,
    GeminiErrorType.RATE_LIMIT_EXCEEDED
  ]

  return retryableTypes.includes(errorType)
}

/**
 * 에러 메시지 생성
 */
export function createErrorMessage(error: unknown): string {
  const errorType = getGeminiErrorType(error)
  
  switch (errorType) {
    case GeminiErrorType.API_KEY_INVALID:
      return 'API 키가 유효하지 않습니다. 환경변수를 확인해주세요.'
    case GeminiErrorType.QUOTA_EXCEEDED:
      return 'API 사용량 한도를 초과했습니다. 잠시 후 다시 시도해주세요.'
    case GeminiErrorType.TIMEOUT:
      return '요청 시간이 초과되었습니다. 네트워크 상태를 확인하고 잠시 후 다시 시도해주세요.'
    case GeminiErrorType.CONTENT_FILTERED:
      return '콘텐츠가 정책에 위반되어 처리할 수 없습니다.'
    case GeminiErrorType.NETWORK_ERROR:
      return '네트워크 오류가 발생했습니다. 연결을 확인해주세요.'
    case GeminiErrorType.RATE_LIMIT_EXCEEDED:
      return '요청 빈도가 너무 높습니다. 잠시 후 다시 시도해주세요.'
    case GeminiErrorType.INVALID_REQUEST:
      return '잘못된 요청입니다. 요청 내용을 확인해주세요.'
    default:
      return '알 수 없는 오류가 발생했습니다.'
  }
}
