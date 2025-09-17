// lib/ai/gemini-client.ts
// Gemini API 클라이언트 구현
// Google Gemini API와의 안전한 통신을 위한 래퍼 클래스
// 에러 핸들링, 재시도 로직, 타임아웃 처리를 포함하여 안정성을 보장하기 위해 존재

import { GoogleGenAI } from '@google/genai'
import { GeminiConfig, GeminiRequest, AIService } from './types'
import { GeminiError, GeminiErrorType, getGeminiErrorType, createErrorMessage, isRetryableError } from './errors'
import { getFinalGeminiConfig } from './config'
import { logAPIUsage, APIUsageLog } from './utils'

/**
 * Gemini API 클라이언트 클래스
 */
export class GeminiClient implements AIService {
  private client: GoogleGenAI
  private config: GeminiConfig
  private requestCount: number = 0
  private lastRequestTime: number = 0

  constructor() {
    this.config = getFinalGeminiConfig()
    this.client = new GoogleGenAI({
      apiKey: this.config.apiKey
    })
  }

  /**
   * 텍스트 생성 메서드
   */
  async generateText(prompt: string): Promise<string> {
    const startTime = Date.now()
    let usageLog: APIUsageLog

    try {
      // 토큰 수 검증
      this.validateTokenLimit(prompt)

      // Rate limiting 체크
      this.checkRateLimit()

      const request: GeminiRequest = {
        prompt,
        maxTokens: this.config.maxTokens
      }

      const response = await this.withRetry(async () => {
        return await this.client.models.generateContent({
          model: this.config.model,
          contents: [{ parts: [{ text: prompt }] }],
          config: {
            maxOutputTokens: request.maxTokens,
            temperature: 0.7,
            topP: 0.8,
            topK: 40
          }
        })
      })

      // 응답 구조 디버깅
      if (this.config.debug) {
        console.log('Gemini API Response:', JSON.stringify(response, null, 2))
      }

      // @google/genai 패키지의 응답 구조에 맞게 수정
      let responseText = ''
      if (response.candidates && response.candidates[0] && response.candidates[0].content && response.candidates[0].content.parts && response.candidates[0].content.parts[0]) {
        const text = response.candidates[0].content.parts[0].text
        if (text) responseText = text
      } else if (response.text) {
        responseText = response.text
      }
      
      if (!responseText) {
        throw new Error('응답에서 텍스트를 찾을 수 없습니다.')
      }
      const latencyMs = Date.now() - startTime

      // 사용량 로깅
      usageLog = {
        timestamp: new Date(),
        model: this.config.model,
        inputTokens: this.estimateTokens(prompt),
        outputTokens: this.estimateTokens(responseText),
        latencyMs,
        success: true
      }

      logAPIUsage(usageLog)

      return responseText

    } catch (error) {
      const latencyMs = Date.now() - startTime
      const errorType = getGeminiErrorType(error)
      
      usageLog = {
        timestamp: new Date(),
        model: this.config.model,
        inputTokens: this.estimateTokens(prompt),
        outputTokens: 0,
        latencyMs,
        success: false,
        error: errorType
      }

      logAPIUsage(usageLog)

      throw new GeminiError(
        errorType,
        createErrorMessage(error),
        error
      )
    }
  }

  /**
   * 요약 생성 메서드
   */
  async generateSummary(content: string): Promise<string> {
    const startTime = Date.now()
    let usageLog: APIUsageLog

    try {
      // 토큰 수 검증
      this.validateTokenLimit(content)

      // Rate limiting 체크
      this.checkRateLimit()

      // 요약 생성 프롬프트 생성
      const prompt = this.createSummaryPrompt(content)

      const request: GeminiRequest = {
        prompt,
        maxTokens: 1000 // 요약은 적당한 길이로 제한
      }

      const response = await this.withRetry(async () => {
        return await this.client.models.generateContent({
          model: this.config.model,
          contents: [{ parts: [{ text: prompt }] }],
          config: {
            maxOutputTokens: request.maxTokens,
            temperature: 0.3, // 요약은 일관성을 위해 낮은 온도 사용
            topP: 0.8,
            topK: 40
          }
        })
      })

      // 응답 구조 디버깅
      if (this.config.debug) {
        console.log('Gemini Summary Generation Response:', JSON.stringify(response, null, 2))
      }

      // 응답 텍스트 추출
      let responseText = ''
      if (response.candidates && response.candidates[0] && response.candidates[0].content && response.candidates[0].content.parts && response.candidates[0].content.parts[0]) {
        const text = response.candidates[0].content.parts[0].text
        if (text) responseText = text
      } else if (response.text) {
        responseText = response.text
      }
      
      if (!responseText) {
        throw new Error('요약 생성 응답에서 텍스트를 찾을 수 없습니다.')
      }

      // 요약 정규화
      const summary = this.normalizeSummary(responseText)
      const latencyMs = Date.now() - startTime

      // 사용량 로깅
      usageLog = {
        timestamp: new Date(),
        model: this.config.model,
        inputTokens: this.estimateTokens(prompt),
        outputTokens: this.estimateTokens(responseText),
        latencyMs,
        success: true
      }

      logAPIUsage(usageLog)

      return summary

    } catch (error) {
      const latencyMs = Date.now() - startTime
      const errorType = getGeminiErrorType(error)
      
      usageLog = {
        timestamp: new Date(),
        model: this.config.model,
        inputTokens: this.estimateTokens(content),
        outputTokens: 0,
        latencyMs,
        success: false,
        error: errorType
      }

      logAPIUsage(usageLog)

      throw new GeminiError(
        errorType,
        createErrorMessage(error),
        error
      )
    }
  }

  /**
   * 요약 생성 프롬프트 생성
   */
  private createSummaryPrompt(content: string): string {
    return `다음 노트 내용을 분석하여 3-6개의 불릿 포인트로 핵심 내용을 요약해주세요.

요약 요구사항:
- 각 불릿 포인트는 명확하고 간결해야 함
- 노트의 주요 주제와 핵심 내용을 포함해야 함
- 사용자가 빠르게 내용을 파악할 수 있도록 구성
- 불필요한 세부사항은 제외
- 각 불릿 포인트는 한 줄로 작성
- 불릿 포인트는 • 기호로 시작

노트 내용:
${content}

요약:`
  }

  /**
   * 요약 정규화
   */
  private normalizeSummary(summaryText: string): string {
    // 불릿 포인트 추출 및 정규화
    const lines = summaryText.split('\n')
    const bulletPoints: string[] = []
    
    for (const line of lines) {
      const trimmedLine = line.trim()
      if (trimmedLine && (trimmedLine.startsWith('•') || trimmedLine.startsWith('-') || trimmedLine.startsWith('*'))) {
        // 불릿 포인트 정규화
        const normalizedPoint = trimmedLine
          .replace(/^[•\-*]\s*/, '• ') // 불릿 포인트 기호 통일
          .trim()
        
        if (normalizedPoint.length > 0) {
          bulletPoints.push(normalizedPoint)
        }
      }
    }

    // 3-6개로 제한
    const limitedPoints = bulletPoints.slice(0, 6)
    
    // 최소 3개가 되도록 보장
    if (limitedPoints.length < 3 && summaryText.trim()) {
      // 불릿 포인트가 아닌 텍스트를 불릿 포인트로 변환
      const textLines = summaryText.split('\n').filter(line => line.trim())
      for (const line of textLines) {
        if (limitedPoints.length >= 6) break
        const trimmedLine = line.trim()
        if (trimmedLine && !trimmedLine.startsWith('•') && !trimmedLine.startsWith('-') && !trimmedLine.startsWith('*')) {
          limitedPoints.push(`• ${trimmedLine}`)
        }
      }
    }

    return limitedPoints.join('\n')
  }
  async generateTags(content: string): Promise<string[]> {
    const startTime = Date.now()
    let usageLog: APIUsageLog

    try {
      // 토큰 수 검증
      this.validateTokenLimit(content)

      // Rate limiting 체크
      this.checkRateLimit()

      // 태그 생성 프롬프트 생성
      const prompt = this.createTagGenerationPrompt(content)

      const request: GeminiRequest = {
        prompt,
        maxTokens: 500 // 태그 생성은 짧은 응답이므로 토큰 수를 줄임
      }

      const response = await this.withRetry(async () => {
        return await this.client.models.generateContent({
          model: this.config.model,
          contents: [{ parts: [{ text: prompt }] }],
          config: {
            maxOutputTokens: request.maxTokens,
            temperature: 0.3, // 태그 생성은 일관성을 위해 낮은 온도 사용
            topP: 0.8,
            topK: 40
          }
        })
      })

      // 응답 구조 디버깅
      if (this.config.debug) {
        console.log('Gemini Tag Generation Response:', JSON.stringify(response, null, 2))
      }

      // 응답 텍스트 추출
      let responseText = ''
      if (response.candidates && response.candidates[0] && response.candidates[0].content && response.candidates[0].content.parts && response.candidates[0].content.parts[0]) {
        const text = response.candidates[0].content.parts[0].text
        if (text) responseText = text
      } else if (response.text) {
        responseText = response.text
      }
      
      if (!responseText) {
        throw new Error('태그 생성 응답에서 텍스트를 찾을 수 없습니다.')
      }

      // 태그 파싱 및 정규화
      const tags = this.parseAndNormalizeTags(responseText)
      const latencyMs = Date.now() - startTime

      // 사용량 로깅
      usageLog = {
        timestamp: new Date(),
        model: this.config.model,
        inputTokens: this.estimateTokens(prompt),
        outputTokens: this.estimateTokens(responseText),
        latencyMs,
        success: true
      }

      logAPIUsage(usageLog)

      return tags

    } catch (error) {
      const latencyMs = Date.now() - startTime
      const errorType = getGeminiErrorType(error)
      
      usageLog = {
        timestamp: new Date(),
        model: this.config.model,
        inputTokens: this.estimateTokens(content),
        outputTokens: 0,
        latencyMs,
        success: false,
        error: errorType
      }

      logAPIUsage(usageLog)

      throw new GeminiError(
        errorType,
        createErrorMessage(error),
        error
      )
    }
  }

  /**
   * 태그 생성 프롬프트 생성
   */
  private createTagGenerationPrompt(content: string): string {
    return `다음 노트 내용을 분석하여 최대 6개의 관련성 높은 태그를 생성해주세요.

태그 생성 요구사항:
- 노트의 주요 주제와 내용을 반영한 태그
- 검색과 분류에 유용한 키워드
- 간결하고 명확한 단어 또는 구문
- 중복되지 않는 서로 다른 관점의 태그
- 영어 또는 한국어로 일관성 있게 생성
- 태그는 쉼표로 구분하여 나열

노트 내용:
${content}

태그 (최대 6개, 쉼표로 구분):`
  }

  /**
   * 태그 응답 파싱 및 정규화
   */
  private parseAndNormalizeTags(responseText: string): string[] {
    // 응답에서 태그 추출
    const lines = responseText.split('\n')
    let tagLine = ''
    
    for (const line of lines) {
      if (line.includes('태그') || line.includes('tag') || line.includes(',')) {
        tagLine = line
        break
      }
    }

    if (!tagLine) {
      // 태그 라인을 찾지 못한 경우 전체 응답을 태그로 처리
      tagLine = responseText
    }

    // 쉼표로 분리하고 정규화
    const rawTags = tagLine
      .split(',')
      .map(tag => tag.trim())
      .filter(tag => tag.length > 0 && tag.length <= 50)
      .slice(0, 6) // 최대 6개로 제한

    // 태그 정규화
    const normalizedTags = rawTags.map(tag => this.normalizeTag(tag))
    
    // 중복 제거
    const uniqueTags = [...new Set(normalizedTags)]

    return uniqueTags
  }

  /**
   * 태그 정규화
   */
  private normalizeTag(tag: string): string {
    return tag
      .trim()
      .toLowerCase()
      .replace(/[^\w\s가-힣-]/g, '') // 특수문자 제거 (하이픈 제외)
      .replace(/\s+/g, ' ') // 연속된 공백을 하나로
      .trim()
  }
  async healthCheck(): Promise<boolean> {
    try {
      const result = await this.generateText('Hello')
      return !!result && result.length > 0
    } catch (error) {
      if (this.config.debug) {
        console.error('Gemini health check failed:', error)
      }
      return false
    }
  }

  /**
   * 재시도 로직이 포함된 API 호출
   */
  private async withRetry<T>(
    operation: () => Promise<T>,
    maxRetries: number = 2, // 재시도 횟수를 줄임
    backoffMs: number = 2000 // 백오프 시간을 늘림
  ): Promise<T> {
    let lastError: Error

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        // 타임아웃을 각 시도마다 적용하지 않고, 전체 작업에 대해 적용
        return await Promise.race([
          operation(),
          this.createTimeoutPromise()
        ])
      } catch (error) {
        lastError = error as Error

        if (this.config.debug) {
          console.log(`Attempt ${attempt} failed:`, error)
        }

        // 재시도 불가능한 에러는 즉시 throw
        if (!isRetryableError(error)) {
          throw error
        }

        if (attempt < maxRetries) {
          const delay = backoffMs * Math.pow(2, attempt - 1) // 지수 백오프
          if (this.config.debug) {
            console.log(`Retrying in ${delay}ms...`)
          }
          await this.sleep(delay)
        }
      }
    }

    throw lastError!
  }

  /**
   * 타임아웃 Promise 생성
   */
  private createTimeoutPromise(): Promise<never> {
    return new Promise((_, reject) => {
      setTimeout(() => {
        reject(new Error('Request timeout'))
      }, this.config.timeout)
    })
  }

  /**
   * 토큰 수 제한 검증
   */
  private validateTokenLimit(text: string): void {
    const estimatedTokens = this.estimateTokens(text)
    const maxInputTokens = this.config.maxTokens - 2000 // 응답용 여유분

    if (estimatedTokens > maxInputTokens) {
      throw new GeminiError(
        GeminiErrorType.INVALID_REQUEST,
        `입력 텍스트가 너무 깁니다. 최대 ${maxInputTokens} 토큰까지 허용됩니다.`
      )
    }
  }

  /**
   * Rate limiting 체크
   */
  private checkRateLimit(): void {
    const now = Date.now()
    const timeSinceLastRequest = now - this.lastRequestTime

    // 1분이 지났으면 카운터 리셋
    if (timeSinceLastRequest > 60000) {
      this.requestCount = 0
    }

    if (this.requestCount >= this.config.rateLimitPerMinute) {
      throw new GeminiError(
        GeminiErrorType.RATE_LIMIT_EXCEEDED,
        '분당 요청 한도를 초과했습니다. 잠시 후 다시 시도해주세요.'
      )
    }

    this.requestCount++
    this.lastRequestTime = now
  }

  /**
   * 토큰 수 추정 (대략적인 계산)
   */
  private estimateTokens(text: string): number {
    // 대략적인 토큰 수 계산 (1 토큰 ≈ 4 문자)
    return Math.ceil(text.length / 4)
  }

  /**
   * 지연 함수
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}
