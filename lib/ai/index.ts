// lib/ai/index.ts
// AI 서비스 메인 진입점
// 모든 AI 관련 기능을 통합하여 외부에서 쉽게 사용할 수 있도록 제공
// 모듈화된 AI 서비스의 일관된 인터페이스를 제공하기 위해 존재

export { GeminiClient } from './gemini-client'
export { GeminiError, GeminiErrorType, getGeminiErrorType, createErrorMessage, isRetryableError } from './errors'
export { getGeminiConfig, getFinalGeminiConfig } from './config'
export { 
  estimateTokens, 
  validateTokenLimit, 
  logAPIUsage, 
  chunkText, 
  createPromptTemplate, 
  cleanText, 
  truncateText, 
  calculateSimilarity 
} from './utils'
export { 
  testBasicTextGeneration, 
  testHealthCheck, 
  testTokenLimit, 
  runAllTests 
} from './test'
export { 
  generateAIText, 
  generateSummaryForNote, 
  generateTagsForNote, 
  regenerateSummaryForNote,
  regenerateTagsForNote,
  getNoteTags,
  addTagToNote,
  removeTagFromNote,
  getPopularTags,
  updateNoteSummaryManually
} from './actions'
export type { 
  GeminiRequest, 
  GeminiResponse, 
  AIService, 
  APIUsageLog, 
  GeminiConfig,
  AIProcessingState,
  AIProcessingStatus
} from './types'

export { useAIProcessing } from './hooks/useAIProcessing'
export { 
  logAIProcessingState, 
  startProcessingTimer, 
  trackErrorFrequency, 
  getUXMetrics, 
  clearMetrics, 
  exportMetrics 
} from './monitoring'

/**
 * 기본 Gemini 클라이언트 인스턴스 생성
 */
export async function createGeminiClient() {
  const { GeminiClient } = await import('./gemini-client')
  return new GeminiClient()
}

/**
 * AI 서비스 초기화 및 설정 검증
 */
export async function initializeAIService(): Promise<{
  success: boolean
  error?: string
}> {
  try {
    await createGeminiClient()
    // 클라이언트 생성이 성공하면 설정이 올바른 것
    return { success: true }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '알 수 없는 오류'
    }
  }
}
