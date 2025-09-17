// lib/ai/types.ts
// AI 서비스 관련 타입 정의
// Gemini API 요청/응답 타입과 공통 인터페이스를 정의
// AI 서비스의 일관된 타입 안전성을 보장하기 위해 존재

/**
 * Gemini API 요청 타입
 */
export interface GeminiRequest {
  prompt: string
  maxTokens?: number
  temperature?: number
  topP?: number
  topK?: number
}

/**
 * Gemini API 응답 타입
 */
export interface GeminiResponse {
  text: string
  usage?: {
    promptTokens: number
    candidatesTokens: number
    totalTokens: number
  }
  finishReason?: string
}

/**
 * AI 서비스 공통 인터페이스
 */
export interface AIService {
  generateText(prompt: string): Promise<string>
  generateTags(content: string): Promise<string[]>
  generateSummary(content: string): Promise<string>
  healthCheck(): Promise<boolean>
}

/**
 * 태그 생성 요청 타입
 */
export interface TagGenerationRequest {
  content: string
  maxTags?: number
  language?: 'ko' | 'en' | 'auto'
}

/**
 * 태그 생성 응답 타입
 */
export interface TagGenerationResponse {
  tags: string[]
  confidence: number
  processingTime: number
}

/**
 * 요약 생성 요청 타입
 */
export interface SummaryGenerationRequest {
  content: string
  maxBulletPoints?: number
  language?: 'ko' | 'en' | 'auto'
}

/**
 * 요약 생성 응답 타입
 */
export interface SummaryGenerationResponse {
  summary: string
  bulletPoints: string[]
  processingTime: number
}

/**
 * API 사용량 로그 타입
 */
export interface APIUsageLog {
  timestamp: Date
  model: string
  inputTokens: number
  outputTokens: number
  latencyMs: number
  success: boolean
  error?: string
}

/**
 * Gemini 설정 타입
 */
export interface GeminiConfig {
  apiKey: string
  model: string
  maxTokens: number
  timeout: number
  debug: boolean
  rateLimitPerMinute: number
}

/**
 * AI 처리 상태 열거형
 */
export enum AIProcessingStatus {
  IDLE = 'idle',
  LOADING = 'loading',
  SUCCESS = 'success',
  ERROR = 'error',
  TIMEOUT = 'timeout',
  CANCELLED = 'cancelled',
  RETRYING = 'retrying'
}

/**
 * AI 처리 상태 인터페이스
 */
export interface AIProcessingState {
  status: AIProcessingStatus
  progress?: number // 0-100
  message?: string
  error?: {
    type: string
    message: string
    retryable: boolean
    retryCount?: number
    maxRetries?: number
  }
  startTime?: Date
  estimatedDuration?: number // milliseconds
  timeoutMs?: number // 기본값: 30000ms (30초)
  persisted?: boolean // 상태 지속성 여부
}