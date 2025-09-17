// __tests__/ai/tag-generation.test.ts
// AI 태그 생성 기능 테스트
// Gemini API를 통한 태그 생성 로직의 정확성과 안정성을 검증하기 위해 존재
// 태그 파싱, 정규화, 에러 처리 등 핵심 기능의 동작을 보장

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

describe('GeminiClient - Tag Generation', () => {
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

  test('should generate tags from note content', async () => {
    const noteContent = `
      오늘은 React와 Next.js를 사용해서 웹 애플리케이션을 개발했습니다.
      컴포넌트 기반 아키텍처로 재사용 가능한 UI를 만들었고,
      서버 사이드 렌더링을 통해 성능을 최적화했습니다.
      TypeScript를 사용해서 타입 안전성도 확보했습니다.
    `

    const mockResponse = {
      response: {
        text: () => 'react, nextjs, typescript, 웹개발, 컴포넌트, ssr'
      }
    }

    mockGenerateContent.mockResolvedValue(mockResponse)

    const tags = await geminiClient.generateTags(noteContent)

    expect(tags).toEqual([
      'react',
      'nextjs', 
      'typescript',
      '웹개발',
      '컴포넌트',
      'ssr'
    ])
    expect(mockGenerateContent).toHaveBeenCalledWith({
      model: expect.any(String),
      contents: [{ parts: [{ text: expect.stringContaining('노트 내용') }] }],
      generationConfig: {
        maxOutputTokens: 500,
        temperature: 0.3,
        topP: 0.8,
        topK: 40
      }
    })
  })

  test('should normalize and deduplicate tags', async () => {
    const noteContent = 'AI와 인공지능에 대한 내용입니다.'

    const mockResponse = {
      response: {
        text: () => 'AI, 인공지능, AI, artificial intelligence, ai'
      }
    }

    mockGenerateContent.mockResolvedValue(mockResponse)

    const tags = await geminiClient.generateTags(noteContent)

    expect(tags).toEqual(['ai', '인공지능', 'artificial intelligence'])
    expect(tags.length).toBeLessThanOrEqual(6)
  })

  test('should limit tags to maximum 6', async () => {
    const noteContent = '다양한 주제에 대한 긴 내용입니다.'

    const mockResponse = {
      response: {
        text: () => 'tag1, tag2, tag3, tag4, tag5, tag6, tag7, tag8'
      }
    }

    mockGenerateContent.mockResolvedValue(mockResponse)

    const tags = await geminiClient.generateTags(noteContent)

    expect(tags.length).toBeLessThanOrEqual(6)
  })

  test('should handle empty content', async () => {
    const noteContent = ''

    await expect(geminiClient.generateTags(noteContent)).rejects.toThrow()
  })

  test('should handle API errors gracefully', async () => {
    const noteContent = '테스트 내용입니다.'

    mockGenerateContent.mockRejectedValue(new Error('API Error'))

    await expect(geminiClient.generateTags(noteContent)).rejects.toThrow()
  })

  test('should filter out invalid tags', async () => {
    const noteContent = '테스트 내용입니다.'

    const mockResponse = {
      response: {
        text: () => 'valid-tag, , invalid@tag, another-valid-tag, '
      }
    }

    mockGenerateContent.mockResolvedValue(mockResponse)

    const tags = await geminiClient.generateTags(noteContent)

    expect(tags).toEqual(['valid-tag', 'another-valid-tag'])
    expect(tags.every(tag => tag.length > 0)).toBe(true)
  })

  test('should handle Korean and English tags', async () => {
    const noteContent = '한국어와 영어가 섞인 내용입니다.'

    const mockResponse = {
      response: {
        text: () => '한국어, english, mixed-content, 혼합'
      }
    }

    mockGenerateContent.mockResolvedValue(mockResponse)

    const tags = await geminiClient.generateTags(noteContent)

    expect(tags).toEqual(['한국어', 'english', 'mixed-content', '혼합'])
  })
})
