// lib/ai/test.ts
// Gemini API 기본 테스트 함수
// API 연결 상태와 기본 기능을 테스트하기 위한 함수들
// 개발 및 배포 시 API 정상 작동을 확인하기 위해 존재

import { GeminiClient } from './gemini-client'
import { GeminiError } from './errors'

/**
 * 기본 텍스트 생성 테스트
 */
export async function testBasicTextGeneration(): Promise<{
  success: boolean
  result?: string
  error?: string
}> {
  try {
    const client = new GeminiClient()
    const result = await client.generateText('안녕하세요! 간단한 인사말을 해주세요.')
    
    return {
      success: true,
      result: result.substring(0, 200) + (result.length > 200 ? '...' : '')
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof GeminiError ? error.message : '알 수 없는 오류'
    }
  }
}

/**
 * 헬스체크 테스트
 */
export async function testHealthCheck(): Promise<{
  success: boolean
  latency?: number
  error?: string
}> {
  try {
    const client = new GeminiClient()
    const startTime = Date.now()
    const isHealthy = await client.healthCheck()
    const latency = Date.now() - startTime

    if (isHealthy) {
      return {
        success: true,
        latency
      }
    } else {
      return {
        success: false,
        error: '헬스체크 실패'
      }
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof GeminiError ? error.message : '알 수 없는 오류'
    }
  }
}

/**
 * 토큰 제한 테스트
 */
export async function testTokenLimit(): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const client = new GeminiClient()
    
    // 매우 긴 텍스트 생성 (토큰 제한 초과)
    const longText = 'a'.repeat(50000) // 약 12,500 토큰
    
    await client.generateText(longText)
    
    return {
      success: false,
      error: '토큰 제한이 제대로 작동하지 않음'
    }
  } catch (error) {
    if (error instanceof GeminiError && error.type === 'INVALID_REQUEST') {
      return {
        success: true
      }
    }
    
    return {
      success: false,
      error: error instanceof GeminiError ? error.message : '알 수 없는 오류'
    }
  }
}

/**
 * 전체 테스트 실행
 */
export async function runAllTests(): Promise<{
  healthCheck: { success: boolean; latency?: number; error?: string }
  basicGeneration: { success: boolean; result?: string; error?: string }
  tokenLimit: { success: boolean; error?: string }
  overallSuccess: boolean
}> {
  console.log('🧪 Gemini API 테스트 시작...')
  
  const [healthCheck, basicGeneration, tokenLimit] = await Promise.all([
    testHealthCheck(),
    testBasicTextGeneration(),
    testTokenLimit()
  ])

  const overallSuccess = healthCheck.success && basicGeneration.success && tokenLimit.success

  console.log('📊 테스트 결과:')
  console.log(`- 헬스체크: ${healthCheck.success ? '✅' : '❌'} ${healthCheck.latency ? `(${healthCheck.latency}ms)` : ''}`)
  console.log(`- 기본 생성: ${basicGeneration.success ? '✅' : '❌'}`)
  console.log(`- 토큰 제한: ${tokenLimit.success ? '✅' : '❌'}`)
  console.log(`- 전체 결과: ${overallSuccess ? '✅ 성공' : '❌ 실패'}`)

  return {
    healthCheck,
    basicGeneration,
    tokenLimit,
    overallSuccess
  }
}
