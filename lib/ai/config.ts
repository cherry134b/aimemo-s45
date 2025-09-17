// lib/ai/config.ts
// AI 서비스 설정 관리
// 환경별 Gemini API 설정을 중앙화하여 관리
// 설정 검증과 기본값 제공을 통해 안정성을 보장하기 위해 존재

import { GeminiConfig } from './types'

/**
 * Gemini API 설정을 가져오는 함수
 */
export function getGeminiConfig(): GeminiConfig {
  const config: GeminiConfig = {
    apiKey: process.env.GEMINI_API_KEY || '',
    model: process.env.GEMINI_MODEL || 'gemini-2.0-flash-001',
    maxTokens: parseInt(process.env.GEMINI_MAX_TOKENS || '8192'),
    timeout: parseInt(process.env.GEMINI_TIMEOUT_MS || '10000'),
    debug: process.env.GEMINI_DEBUG === 'true',
    rateLimitPerMinute: parseInt(process.env.GEMINI_RATE_LIMIT || '60')
  }

  // 필수 설정 검증
  validateGeminiConfig(config)

  return config
}

/**
 * Gemini 설정 검증 함수
 */
function validateGeminiConfig(config: GeminiConfig): void {
  if (!config.apiKey) {
    throw new Error('GEMINI_API_KEY 환경변수가 설정되지 않았습니다.')
  }

  if (config.maxTokens <= 0 || config.maxTokens > 32768) {
    throw new Error('GEMINI_MAX_TOKENS는 1-32768 범위여야 합니다.')
  }

  if (config.timeout <= 0 || config.timeout > 60000) {
    throw new Error('GEMINI_TIMEOUT_MS는 1-60000 범위여야 합니다.')
  }

  if (config.rateLimitPerMinute <= 0) {
    throw new Error('GEMINI_RATE_LIMIT는 0보다 커야 합니다.')
  }
}

/**
 * 환경별 설정 오버라이드
 */
export function getEnvironmentConfig(): Partial<GeminiConfig> {
  const nodeEnv = process.env.NODE_ENV || 'development'

  switch (nodeEnv) {
    case 'production':
      return {
        debug: false,
        timeout: 15000, // 프로덕션에서는 더 긴 타임아웃
        rateLimitPerMinute: 30 // 프로덕션에서는 더 보수적인 제한
      }
    case 'development':
    default:
      return {
        debug: true,
        timeout: 30000, // 개발 환경에서 타임아웃을 30초로 증가
        rateLimitPerMinute: 60
      }
  }
}

/**
 * 최종 설정 병합 함수
 */
export function getFinalGeminiConfig(): GeminiConfig {
  const baseConfig = getGeminiConfig()
  const envConfig = getEnvironmentConfig()

  return {
    ...baseConfig,
    ...envConfig
  }
}
