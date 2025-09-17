// lib/ai/utils.ts
// AI 서비스 유틸리티 함수들
// 토큰 계산, 사용량 로깅, 공통 헬퍼 함수들을 제공
// AI 서비스의 공통 기능을 중앙화하여 재사용성을 높이기 위해 존재

import { APIUsageLog } from './types'

// Re-export for convenience
export type { APIUsageLog }

/**
 * 텍스트의 토큰 수를 추정하는 함수
 */
export function estimateTokens(text: string): number {
  // 대략적인 토큰 수 계산 (1 토큰 ≈ 4 문자)
  return Math.ceil(text.length / 4)
}

/**
 * 토큰 제한 검증 함수
 */
export function validateTokenLimit(
  inputTokens: number,
  maxTokens: number = 8192
): boolean {
  // 응답용 토큰도 고려하여 여유분 확보
  const reservedTokens = 2000
  return inputTokens <= maxTokens - reservedTokens
}

/**
 * API 사용량 로깅 함수
 */
export function logAPIUsage(log: APIUsageLog): void {
  // 개발 환경에서는 콘솔 출력
  if (process.env.NODE_ENV === 'development') {
    console.log('[Gemini API Usage]', {
      timestamp: log.timestamp.toISOString(),
      model: log.model,
      inputTokens: log.inputTokens,
      outputTokens: log.outputTokens,
      latencyMs: log.latencyMs,
      success: log.success,
      error: log.error
    })
  }

  // 프로덕션에서는 실제 로깅 시스템으로 전송
  // TODO: 로깅 시스템 연동 (예: Winston, Pino 등)
  if (process.env.NODE_ENV === 'production') {
    // 실제 로깅 시스템 구현 예정
    // logger.info('Gemini API Usage', log)
  }
}

/**
 * 텍스트를 청크로 분할하는 함수 (긴 텍스트 처리용)
 */
export function chunkText(text: string, maxChunkSize: number = 4000): string[] {
  const chunks: string[] = []
  let currentChunk = ''

  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0)

  for (const sentence of sentences) {
    const trimmedSentence = sentence.trim()
    if (!trimmedSentence) continue

    // 현재 청크에 문장을 추가했을 때의 크기
    const potentialChunk = currentChunk + (currentChunk ? '. ' : '') + trimmedSentence

    if (estimateTokens(potentialChunk) <= maxChunkSize) {
      currentChunk = potentialChunk
    } else {
      // 현재 청크가 비어있지 않으면 저장
      if (currentChunk) {
        chunks.push(currentChunk)
        currentChunk = trimmedSentence
      } else {
        // 문장 자체가 너무 길면 강제로 분할
        chunks.push(trimmedSentence.substring(0, maxChunkSize * 4))
        currentChunk = trimmedSentence.substring(maxChunkSize * 4)
      }
    }
  }

  // 마지막 청크 추가
  if (currentChunk) {
    chunks.push(currentChunk)
  }

  return chunks
}

/**
 * 프롬프트 템플릿 생성 함수
 */
export function createPromptTemplate(
  template: string,
  variables: Record<string, string>
): string {
  let result = template

  for (const [key, value] of Object.entries(variables)) {
    const placeholder = `{{${key}}}`
    result = result.replace(new RegExp(placeholder, 'g'), value)
  }

  return result
}

/**
 * 텍스트 정리 함수 (AI 응답 후처리용)
 */
export function cleanText(text: string): string {
  return text
    .trim()
    .replace(/\n\s*\n/g, '\n') // 연속된 빈 줄 제거
    .replace(/\s+/g, ' ') // 연속된 공백을 하나로
    .replace(/^\d+\.\s*/gm, '') // 번호 목록 제거
    .trim()
}

/**
 * 안전한 텍스트 길이 제한 함수
 */
export function truncateText(text: string, maxLength: number = 1000): string {
  if (text.length <= maxLength) return text
  
  const truncated = text.substring(0, maxLength)
  const lastSpaceIndex = truncated.lastIndexOf(' ')
  
  if (lastSpaceIndex > maxLength * 0.8) {
    return truncated.substring(0, lastSpaceIndex) + '...'
  }
  
  return truncated + '...'
}

/**
 * 텍스트 유사도 계산 (간단한 버전)
 */
export function calculateSimilarity(text1: string, text2: string): number {
  const words1 = text1.toLowerCase().split(/\s+/)
  const words2 = text2.toLowerCase().split(/\s+/)
  
  const set1 = new Set(words1)
  const set2 = new Set(words2)
  
  const intersection = new Set([...set1].filter(x => set2.has(x)))
  const union = new Set([...set1, ...set2])
  
  return intersection.size / union.size
}
