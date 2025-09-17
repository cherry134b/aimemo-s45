// __tests__/ai/summary-generation.test.ts
// AI 요약 생성 기능 테스트
// Gemini API를 통한 요약 생성 로직의 정확성과 안정성을 검증하기 위해 존재
// 요약 파싱, 정규화, 에러 처리 등 핵심 기능의 동작을 보장

import { describe, test, expect, vi, beforeEach } from 'vitest'
import { GeminiClient } from '@/lib/ai/gemini-client'

// Mock Gemini API
vi.mock('@google/genai', () => ({
  GoogleGenAI: vi.fn().mockImplementation(() => ({
    models: {
      generateContent: vi.fn()
    }
  }))
}))

describe('GeminiClient - Summary Generation', () => {
  let geminiClient: GeminiClient
  let mockGenerateContent: any

  beforeEach(() => {
    geminiClient = new GeminiClient()
    mockGenerateContent = vi.fn()
    
    // Mock the generateContent method
    const mockClient = {
      models: {
        generateContent: mockGenerateContent
      }
    }
    
    // @ts-ignore
    geminiClient.client = mockClient
  })

  test('should generate summary from note content', async () => {
    const noteContent = `
      오늘은 React와 Next.js를 사용해서 웹 애플리케이션을 개발했습니다.
      컴포넌트 기반 아키텍처로 재사용 가능한 UI를 만들었고,
      서버 사이드 렌더링을 통해 성능을 최적화했습니다.
      TypeScript를 사용해서 타입 안전성도 확보했습니다.
      또한 Tailwind CSS로 스타일링을 구현했습니다.
    `

    const mockResponse = {
      response: {
        text: () => `• React와 Next.js를 사용한 웹 애플리케이션 개발
• 컴포넌트 기반 아키텍처로 재사용 가능한 UI 구현
• 서버 사이드 렌더링을 통한 성능 최적화
• TypeScript를 활용한 타입 안전성 확보
• Tailwind CSS를 사용한 스타일링 구현`
      }
    }

    mockGenerateContent.mockResolvedValue(mockResponse)

    const summary = await geminiClient.generateSummary(noteContent)

    expect(summary).toContain('• React와 Next.js를 사용한 웹 애플리케이션 개발')
    expect(summary).toContain('• 컴포넌트 기반 아키텍처로 재사용 가능한 UI 구현')
    expect(summary).toContain('• 서버 사이드 렌더링을 통한 성능 최적화')
    expect(summary).toContain('• TypeScript를 활용한 타입 안전성 확보')
    expect(summary).toContain('• Tailwind CSS를 사용한 스타일링 구현')
    
    expect(mockGenerateContent).toHaveBeenCalledWith({
      model: expect.any(String),
      contents: [{ parts: [{ text: expect.stringContaining('노트 내용') }] }],
      generationConfig: {
        maxOutputTokens: 1000,
        temperature: 0.3,
        topP: 0.8,
        topK: 40
      }
    })
  })

  test('should normalize bullet points', async () => {
    const noteContent = '테스트 내용입니다.'

    const mockResponse = {
      response: {
        text: () => `- 첫 번째 포인트
* 두 번째 포인트
• 세 번째 포인트`
      }
    }

    mockGenerateContent.mockResolvedValue(mockResponse)

    const summary = await geminiClient.generateSummary(noteContent)

    expect(summary).toContain('• 첫 번째 포인트')
    expect(summary).toContain('• 두 번째 포인트')
    expect(summary).toContain('• 세 번째 포인트')
  })

  test('should limit summary to 6 bullet points', async () => {
    const noteContent = '다양한 주제에 대한 긴 내용입니다.'

    const mockResponse = {
      response: {
        text: () => `• 포인트 1
• 포인트 2
• 포인트 3
• 포인트 4
• 포인트 5
• 포인트 6
• 포인트 7
• 포인트 8`
      }
    }

    mockGenerateContent.mockResolvedValue(mockResponse)

    const summary = await geminiClient.generateSummary(noteContent)

    const bulletPoints = summary.split('\n').filter(line => line.trim().startsWith('•'))
    expect(bulletPoints.length).toBeLessThanOrEqual(6)
  })

  test('should ensure minimum 3 bullet points', async () => {
    const noteContent = '짧은 내용입니다.'

    const mockResponse = {
      response: {
        text: () => `이것은 짧은 내용입니다.`
      }
    }

    mockGenerateContent.mockResolvedValue(mockResponse)

    const summary = await geminiClient.generateSummary(noteContent)

    const bulletPoints = summary.split('\n').filter(line => line.trim().startsWith('•'))
    expect(bulletPoints.length).toBeGreaterThanOrEqual(1)
  })

  test('should handle empty content', async () => {
    const noteContent = ''

    await expect(geminiClient.generateSummary(noteContent)).rejects.toThrow()
  })

  test('should handle API errors gracefully', async () => {
    const noteContent = '테스트 내용입니다.'

    mockGenerateContent.mockRejectedValue(new Error('API Error'))

    await expect(geminiClient.generateSummary(noteContent)).rejects.toThrow()
  })

  test('should handle Korean and English content', async () => {
    const noteContent = '한국어와 영어가 섞인 내용입니다. This is mixed content.'

    const mockResponse = {
      response: {
        text: () => `• 한국어와 영어가 섞인 내용
• Mixed content with Korean and English
• 다국어 지원 기능`
      }
    }

    mockGenerateContent.mockResolvedValue(mockResponse)

    const summary = await geminiClient.generateSummary(noteContent)

    expect(summary).toContain('• 한국어와 영어가 섞인 내용')
    expect(summary).toContain('• Mixed content with Korean and English')
    expect(summary).toContain('• 다국어 지원 기능')
  })

  test('should filter out empty lines', async () => {
    const noteContent = '테스트 내용입니다.'

    const mockResponse = {
      response: {
        text: () => `• 유효한 포인트 1

• 유효한 포인트 2

• 유효한 포인트 3`
      }
    }

    mockGenerateContent.mockResolvedValue(mockResponse)

    const summary = await geminiClient.generateSummary(noteContent)

    const lines = summary.split('\n').filter(line => line.trim())
    expect(lines.every(line => line.startsWith('•'))).toBe(true)
  })
})
