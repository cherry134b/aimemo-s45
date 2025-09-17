// __tests__/integration/ai-status-flow.test.tsx
// AI 상태 플로우 통합 테스트
// AI 처리 상태 표시 컴포넌트들의 통합 동작과 사용자 상호작용 검증
// 전체 AI 상태 관리 시스템의 일관성과 사용자 경험을 보장하기 위해 존재

import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { AIProcessingStatus } from '@/lib/ai/types'
import { AIProcessingStatus as AIProcessingStatusComponent } from '@/components/notes/ai-processing-status'

// 타이머 모킹
jest.useFakeTimers()

describe('AI Status Flow Integration', () => {
  beforeEach(() => {
    jest.clearAllTimers()
  })

  afterEach(() => {
    jest.runOnlyPendingTimers()
    jest.useRealTimers()
    jest.useFakeTimers()
  })

  const mockSummaryState = {
    status: AIProcessingStatus.IDLE,
    persisted: true
  }

  const mockTagsState = {
    status: AIProcessingStatus.IDLE,
    persisted: true
  }

  it('모든 상태가 IDLE일 때 컴포넌트가 렌더링되지 않는다', () => {
    render(
      <AIProcessingStatusComponent
        summaryState={mockSummaryState}
        tagsState={mockTagsState}
      />
    )
    
    expect(screen.queryByRole('region')).not.toBeInTheDocument()
  })

  it('요약 로딩 상태를 올바르게 표시한다', () => {
    const loadingSummaryState = {
      ...mockSummaryState,
      status: AIProcessingStatus.LOADING,
      progress: 50,
      estimatedDuration: 5000
    }

    render(
      <AIProcessingStatusComponent
        summaryState={loadingSummaryState}
        tagsState={mockTagsState}
      />
    )
    
    expect(screen.getByText('AI 요약 생성 중...')).toBeInTheDocument()
    expect(screen.getByText('50% 완료')).toBeInTheDocument()
    expect(screen.getByText('예상 소요 시간: 5초')).toBeInTheDocument()
  })

  it('태그 로딩 상태를 올바르게 표시한다', () => {
    const loadingTagsState = {
      ...mockTagsState,
      status: AIProcessingStatus.LOADING,
      progress: 75,
      estimatedDuration: 3000
    }

    render(
      <AIProcessingStatusComponent
        summaryState={mockSummaryState}
        tagsState={loadingTagsState}
      />
    )
    
    expect(screen.getByText('AI 태그 생성 중...')).toBeInTheDocument()
    expect(screen.getByText('75% 완료')).toBeInTheDocument()
    expect(screen.getByText('예상 소요 시간: 3초')).toBeInTheDocument()
  })

  it('요약 성공 상태를 올바르게 표시한다', () => {
    const successSummaryState = {
      ...mockSummaryState,
      status: AIProcessingStatus.SUCCESS
    }

    const onDismissSummary = jest.fn()

    render(
      <AIProcessingStatusComponent
        summaryState={successSummaryState}
        tagsState={mockTagsState}
        onDismissSummary={onDismissSummary}
      />
    )
    
    expect(screen.getByText('AI 요약 생성 완료!')).toBeInTheDocument()
    
    const dismissButton = screen.getByLabelText('성공 메시지 닫기')
    fireEvent.click(dismissButton)
    expect(onDismissSummary).toHaveBeenCalledTimes(1)
  })

  it('태그 성공 상태를 올바르게 표시한다', () => {
    const successTagsState = {
      ...mockTagsState,
      status: AIProcessingStatus.SUCCESS
    }

    const onDismissTags = jest.fn()

    render(
      <AIProcessingStatusComponent
        summaryState={mockSummaryState}
        tagsState={successTagsState}
        onDismissTags={onDismissTags}
      />
    )
    
    expect(screen.getByText('AI 태그 생성 완료!')).toBeInTheDocument()
    
    const dismissButton = screen.getByLabelText('성공 메시지 닫기')
    fireEvent.click(dismissButton)
    expect(onDismissTags).toHaveBeenCalledTimes(1)
  })

  it('요약 에러 상태를 올바르게 표시하고 재시도 기능을 제공한다', () => {
    const errorSummaryState = {
      ...mockSummaryState,
      status: AIProcessingStatus.ERROR,
      error: {
        type: 'NETWORK_ERROR',
        message: '네트워크 연결을 확인해주세요.',
        retryable: true,
        retryCount: 1,
        maxRetries: 3
      }
    }

    const onRetrySummary = jest.fn()
    const onDismissSummary = jest.fn()

    render(
      <AIProcessingStatusComponent
        summaryState={errorSummaryState}
        tagsState={mockTagsState}
        onRetrySummary={onRetrySummary}
        onDismissSummary={onDismissSummary}
      />
    )
    
    expect(screen.getByText('AI 처리 실패')).toBeInTheDocument()
    expect(screen.getByText('네트워크 연결을 확인해주세요. 연결 후 다시 시도합니다.')).toBeInTheDocument()
    
    const retryButton = screen.getByText('다시 시도 (1/3)')
    fireEvent.click(retryButton)
    expect(onRetrySummary).toHaveBeenCalledTimes(1)
    
    const dismissButton = screen.getByText('닫기')
    fireEvent.click(dismissButton)
    expect(onDismissSummary).toHaveBeenCalledTimes(1)
  })

  it('태그 에러 상태를 올바르게 표시하고 재시도 기능을 제공한다', () => {
    const errorTagsState = {
      ...mockTagsState,
      status: AIProcessingStatus.ERROR,
      error: {
        type: 'TIMEOUT',
        message: 'AI 처리 시간이 초과되었습니다.',
        retryable: true,
        retryCount: 2,
        maxRetries: 3
      }
    }

    const onRetryTags = jest.fn()
    const onDismissTags = jest.fn()

    render(
      <AIProcessingStatusComponent
        summaryState={mockSummaryState}
        tagsState={errorTagsState}
        onRetryTags={onRetryTags}
        onDismissTags={onDismissTags}
      />
    )
    
    expect(screen.getByText('AI 처리 실패')).toBeInTheDocument()
    expect(screen.getByText('AI 처리 시간이 초과되었습니다. 자동으로 다시 시도합니다.')).toBeInTheDocument()
    
    const retryButton = screen.getByText('다시 시도 (2/3)')
    fireEvent.click(retryButton)
    expect(onRetryTags).toHaveBeenCalledTimes(1)
  })

  it('재시도 중 상태를 올바르게 표시한다', () => {
    const retryingSummaryState = {
      ...mockSummaryState,
      status: AIProcessingStatus.RETRYING,
      progress: 25,
      estimatedDuration: 5000,
      message: '다시 시도 중...'
    }

    render(
      <AIProcessingStatusComponent
        summaryState={retryingSummaryState}
        tagsState={mockTagsState}
      />
    )
    
    expect(screen.getByText('다시 시도 중...')).toBeInTheDocument()
    expect(screen.getByText('25% 완료')).toBeInTheDocument()
  })

  it('요약과 태그 상태를 동시에 표시한다', () => {
    const loadingSummaryState = {
      ...mockSummaryState,
      status: AIProcessingStatus.LOADING,
      progress: 60
    }

    const errorTagsState = {
      ...mockTagsState,
      status: AIProcessingStatus.ERROR,
      error: {
        type: 'API_ERROR',
        message: 'AI 서비스에 일시적인 문제가 발생했습니다.',
        retryable: true,
        retryCount: 0,
        maxRetries: 3
      }
    }

    render(
      <AIProcessingStatusComponent
        summaryState={loadingSummaryState}
        tagsState={errorTagsState}
      />
    )
    
    expect(screen.getByText('AI 요약 생성 중...')).toBeInTheDocument()
    expect(screen.getByText('AI 처리 실패')).toBeInTheDocument()
    expect(screen.getByText('AI 서비스에 일시적인 문제가 발생했습니다. 다시 시도해주세요.')).toBeInTheDocument()
  })

  it('접근성 속성을 올바르게 설정한다', () => {
    const loadingSummaryState = {
      ...mockSummaryState,
      status: AIProcessingStatus.LOADING
    }

    render(
      <AIProcessingStatusComponent
        summaryState={loadingSummaryState}
        tagsState={mockTagsState}
      />
    )
    
    const regionElement = screen.getByRole('region')
    expect(regionElement).toHaveAttribute('aria-label', 'AI 처리 상태')
    
    const groupElement = screen.getByRole('group')
    expect(groupElement).toHaveAttribute('aria-label', '요약 생성 상태')
  })

  it('재시도 한도 초과 시 재시도 버튼이 비활성화된다', () => {
    const errorSummaryState = {
      ...mockSummaryState,
      status: AIProcessingStatus.ERROR,
      error: {
        type: 'NETWORK_ERROR',
        message: '네트워크 연결을 확인해주세요.',
        retryable: true,
        retryCount: 3,
        maxRetries: 3
      }
    }

    render(
      <AIProcessingStatusComponent
        summaryState={errorSummaryState}
        tagsState={mockTagsState}
      />
    )
    
    const retryButton = screen.getByText('재시도 한도 초과')
    expect(retryButton).toBeDisabled()
  })

  it('커스텀 클래스를 적용한다', () => {
    const loadingSummaryState = {
      ...mockSummaryState,
      status: AIProcessingStatus.LOADING
    }

    const customClass = 'custom-status'

    render(
      <AIProcessingStatusComponent
        summaryState={loadingSummaryState}
        tagsState={mockTagsState}
        className={customClass}
      />
    )
    
    expect(screen.getByRole('region')).toHaveClass(customClass)
  })
})
