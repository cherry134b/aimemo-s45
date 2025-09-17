// __tests__/integration/regeneration-flow.test.tsx
// 재생성 플로우 통합 테스트
// 재생성 기능의 전체 플로우와 AI 상태 표시 통합을 테스트
// 사용자 시나리오와 에러 처리를 검증하기 위해 존재

import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { NoteSummary } from '@/components/notes/note-summary'
import { NoteTags } from '@/components/notes/note-tags'
import { AIProcessingStatusDisplayDisplay } from '@/components/notes/ai-processing-status'
import { useAIProcessing } from '@/lib/ai/hooks/useAIProcessing'
import { AIProcessingStatusDisplay as Status } from '@/lib/ai/types'

// Mock AI actions
jest.mock('@/lib/ai/actions', () => ({
  regenerateSummaryForNote: jest.fn(),
  regenerateTagsForNote: jest.fn(),
  generateSummaryForNote: jest.fn(),
  generateTagsForNote: jest.fn(),
  updateNoteSummaryManually: jest.fn(),
  addTagToNote: jest.fn(),
  removeTagFromNote: jest.fn(),
  getNoteTags: jest.fn(),
}))

// Mock AI processing hook
jest.mock('@/lib/ai/hooks/useAIProcessing', () => ({
  useAIProcessing: jest.fn(),
}))

// Mock toast
jest.mock('sonner', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}))

const mockUseAIProcessing = useAIProcessing as jest.MockedFunction<typeof useAIProcessing>

describe('Regeneration Flow Integration', () => {
  const mockAIProcessing = {
    state: {
      status: Status.IDLE,
      progress: 0,
      error: undefined,
      startTime: undefined,
      estimatedDuration: undefined,
      timeoutMs: 30000,
      persisted: true,
    },
    startProcessing: jest.fn(),
    updateProgress: jest.fn(),
    completeProcessing: jest.fn(),
    handleError: jest.fn(),
    handleTimeout: jest.fn(),
    retry: jest.fn(),
    reset: jest.fn(),
    persistState: jest.fn(),
    restoreState: jest.fn(),
    clearPersistedState: jest.fn(),
  }

  beforeEach(() => {
    jest.clearAllMocks()
    mockUseAIProcessing.mockReturnValue(mockAIProcessing)
  })

  describe('NoteSummary Regeneration', () => {
    it('integrates with AI processing state', async () => {
      const { regenerateSummaryForNote } = require('@/lib/ai/actions')
      regenerateSummaryForNote.mockResolvedValue({
        success: true,
        summary: '새로운 요약',
      })

      render(
        <NoteSummary
          noteId="test-note-id"
          summary="기존 요약"
          isLoading={false}
          editable={true}
        />
      )

      // 재생성 버튼 클릭
      const regenerateButton = screen.getByText('요약 재생성')
      fireEvent.click(regenerateButton)

      // 확인 다이얼로그에서 재생성 확인
      await waitFor(() => {
        expect(screen.getByText('재생성 확인')).toBeInTheDocument()
      })

      const confirmButton = screen.getByText('재생성')
      fireEvent.click(confirmButton)

      // AI 처리 상태 시작 확인
      expect(mockAIProcessing.startProcessing).toHaveBeenCalled()
    })

    it('handles regeneration error with AI state', async () => {
      const { regenerateSummaryForNote } = require('@/lib/ai/actions')
      regenerateSummaryForNote.mockResolvedValue({
        success: false,
        error: '재생성 실패',
      })

      render(
        <NoteSummary
          noteId="test-note-id"
          summary="기존 요약"
          isLoading={false}
          editable={true}
        />
      )

      const regenerateButton = screen.getByText('요약 재생성')
      fireEvent.click(regenerateButton)

      await waitFor(() => {
        expect(screen.getByText('재생성 확인')).toBeInTheDocument()
      })

      const confirmButton = screen.getByText('재생성')
      fireEvent.click(confirmButton)

      await waitFor(() => {
        expect(mockAIProcessing.handleError).toHaveBeenCalled()
      })
    })
  })

  describe('NoteTags Regeneration', () => {
    it('integrates with AI processing state', async () => {
      const { regenerateTagsForNote } = require('@/lib/ai/actions')
      regenerateTagsForNote.mockResolvedValue({
        success: true,
        tags: ['새로운', '태그'],
      })

      render(
        <NoteTags
          noteId="test-note-id"
          tags={[{ id: '1', name: '기존' }, { id: '2', name: '태그' }]}
          isLoading={false}
          editable={true}
        />
      )

      const regenerateButton = screen.getByText('태그 재생성')
      fireEvent.click(regenerateButton)

      await waitFor(() => {
        expect(screen.getByText('재생성 확인')).toBeInTheDocument()
      })

      const confirmButton = screen.getByText('재생성')
      fireEvent.click(confirmButton)

      expect(mockAIProcessing.startProcessing).toHaveBeenCalled()
    })
  })

  describe('AI Processing Status Integration', () => {
    it('displays loading state during regeneration', () => {
      mockUseAIProcessing.mockReturnValue({
        ...mockAIProcessing,
        state: {
          ...mockAIProcessing.state,
          status: Status.LOADING,
          progress: 50,
          message: '재생성 중...',
        },
      })

      render(
        <AIProcessingStatusDisplay
          summaryState={mockAIProcessing.state}
          tagsState={mockAIProcessing.state}
          onRetrySummary={jest.fn()}
          onRetryTags={jest.fn()}
          onDismissSummary={jest.fn()}
          onDismissTags={jest.fn()}
        />
      )

      expect(screen.getByText('AI 요약 생성 중...')).toBeInTheDocument()
    })

    it('displays success state after regeneration', () => {
      mockUseAIProcessing.mockReturnValue({
        ...mockAIProcessing,
        state: {
          ...mockAIProcessing.state,
          status: Status.SUCCESS,
          progress: 100,
        },
      })

      render(
        <AIProcessingStatusDisplay
          summaryState={mockAIProcessing.state}
          tagsState={mockAIProcessing.state}
          onRetrySummary={jest.fn()}
          onRetryTags={jest.fn()}
          onDismissSummary={jest.fn()}
          onDismissTags={jest.fn()}
        />
      )

      expect(screen.getByText('AI 요약 생성 완료!')).toBeInTheDocument()
    })

    it('displays error state with retry option', () => {
      const mockRetry = jest.fn()
      mockUseAIProcessing.mockReturnValue({
        ...mockAIProcessing,
        state: {
          ...mockAIProcessing.state,
          status: Status.ERROR,
          error: {
            type: 'API_ERROR',
            message: 'API 오류',
            retryable: true,
            retryCount: 0,
            maxRetries: 3,
          },
        },
      })

      render(
        <AIProcessingStatusDisplay
          summaryState={mockAIProcessing.state}
          tagsState={mockAIProcessing.state}
          onRetrySummary={mockRetry}
          onRetryTags={jest.fn()}
          onDismissSummary={jest.fn()}
          onDismissTags={jest.fn()}
        />
      )

      expect(screen.getByText('AI 처리 실패')).toBeInTheDocument()
      
      const retryButton = screen.getByText('다시 시도 (0/3)')
      fireEvent.click(retryButton)
      
      expect(mockRetry).toHaveBeenCalled()
    })
  })

  describe('Error Handling', () => {
    it('handles network errors gracefully', async () => {
      const { regenerateSummaryForNote } = require('@/lib/ai/actions')
      regenerateSummaryForNote.mockRejectedValue(new Error('네트워크 오류'))

      render(
        <NoteSummary
          noteId="test-note-id"
          summary="기존 요약"
          isLoading={false}
          editable={true}
        />
      )

      const regenerateButton = screen.getByText('요약 재생성')
      fireEvent.click(regenerateButton)

      await waitFor(() => {
        expect(screen.getByText('재생성 확인')).toBeInTheDocument()
      })

      const confirmButton = screen.getByText('재생성')
      fireEvent.click(confirmButton)

      await waitFor(() => {
        expect(mockAIProcessing.handleError).toHaveBeenCalledWith(
          expect.objectContaining({
            message: '요약 재생성 중 오류가 발생했습니다.',
          })
        )
      })
    })
  })
})
