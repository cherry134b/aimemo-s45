// __tests__/components/ai-error.test.tsx
// AI 에러 컴포넌트 테스트
// 에러 메시지 표시, 재시도 기능, 접근성 속성 검증
// 에러 상황에서의 사용자 경험과 복구 기능을 보장하기 위해 존재

import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { AIError } from '@/components/ui/ai-error'

describe('AIError', () => {
  const mockError = {
    type: 'NETWORK_ERROR',
    message: '네트워크 연결을 확인해주세요.',
    retryable: true,
    retryCount: 1,
    maxRetries: 3
  }

  it('에러 메시지를 올바르게 표시한다', () => {
    render(<AIError error={mockError} />)
    
    expect(screen.getByText('AI 처리 실패')).toBeInTheDocument()
    expect(screen.getByText('네트워크 연결을 확인해주세요. 연결 후 다시 시도합니다.')).toBeInTheDocument()
  })

  it('재시도 버튼을 표시한다', () => {
    const onRetry = jest.fn()
    render(<AIError error={mockError} onRetry={onRetry} />)
    
    const retryButton = screen.getByText('다시 시도 (1/3)')
    expect(retryButton).toBeInTheDocument()
    expect(retryButton).not.toBeDisabled()
  })

  it('재시도 버튼 클릭 시 콜백을 호출한다', () => {
    const onRetry = jest.fn()
    render(<AIError error={mockError} onRetry={onRetry} />)
    
    const retryButton = screen.getByText('다시 시도 (1/3)')
    fireEvent.click(retryButton)
    
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('재시도 한도 초과 시 버튼을 비활성화한다', () => {
    const maxRetriesError = {
      ...mockError,
      retryCount: 3,
      maxRetries: 3
    }
    
    const onRetry = jest.fn()
    render(<AIError error={maxRetriesError} onRetry={onRetry} />)
    
    const retryButton = screen.getByText('재시도 한도 초과')
    expect(retryButton).toBeDisabled()
  })

  it('닫기 버튼을 표시하고 클릭 시 콜백을 호출한다', () => {
    const onDismiss = jest.fn()
    render(<AIError error={mockError} onRetry={jest.fn()} onDismiss={onDismiss} />)
    
    const dismissButton = screen.getByText('닫기')
    expect(dismissButton).toBeInTheDocument()
    
    fireEvent.click(dismissButton)
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })

  it('재시도 불가능한 에러에서는 재시도 버튼을 표시하지 않는다', () => {
    const nonRetryableError = {
      ...mockError,
      retryable: false
    }
    
    render(<AIError error={nonRetryableError} />)
    
    expect(screen.queryByText(/다시 시도/)).not.toBeInTheDocument()
  })

  it('다양한 에러 타입에 대한 메시지를 올바르게 표시한다', () => {
    const errorTypes = [
      { type: 'TIMEOUT', expected: 'AI 처리 시간이 초과되었습니다. 자동으로 다시 시도합니다.' },
      { type: 'QUOTA_EXCEEDED', expected: 'AI API 사용량이 초과되었습니다. 잠시 후 다시 시도해주세요.' },
      { type: 'API_ERROR', expected: 'AI 서비스에 일시적인 문제가 발생했습니다. 다시 시도해주세요.' },
      { type: 'SESSION_RESTORED', expected: '이전 세션에서 처리 중이던 작업이 중단되었습니다. 다시 시도해주세요.' },
      { type: 'UNKNOWN', expected: '알 수 없는 오류가 발생했습니다. 다시 시도해주세요.' }
    ]

    errorTypes.forEach(({ type, expected }) => {
      const { unmount } = render(<AIError error={{ ...mockError, type }} />)
      expect(screen.getByText(expected)).toBeInTheDocument()
      unmount()
    })
  })

  it('키보드 네비게이션을 지원한다', () => {
    const onRetry = jest.fn()
    render(<AIError error={mockError} onRetry={onRetry} />)
    
    const retryButton = screen.getByText('다시 시도 (1/3)')
    
    // Enter 키
    fireEvent.keyDown(retryButton, { key: 'Enter' })
    expect(onRetry).toHaveBeenCalledTimes(1)
    
    // Space 키
    fireEvent.keyDown(retryButton, { key: ' ' })
    expect(onRetry).toHaveBeenCalledTimes(2)
  })

  it('접근성 속성을 올바르게 설정한다', () => {
    render(<AIError error={mockError} />)
    
    const alertElement = screen.getByRole('alert')
    expect(alertElement).toHaveAttribute('aria-live', 'assertive')
    expect(alertElement).toHaveAttribute('aria-label', 'AI 처리 실패')
    
    const retryButton = screen.getByText('다시 시도 (1/3)')
    expect(retryButton).toHaveAttribute('aria-label', 'AI 처리 다시 시도')
  })

  it('개발 환경에서 원본 에러 메시지를 표시한다', () => {
    const originalEnv = process.env.NODE_ENV
    process.env.NODE_ENV = 'development'
    
    render(<AIError error={mockError} />)
    expect(screen.getByText(mockError.message)).toBeInTheDocument()
    
    process.env.NODE_ENV = originalEnv
  })

  it('커스텀 클래스를 적용한다', () => {
    const customClass = 'custom-error'
    render(<AIError error={mockError} className={customClass} />)
    
    expect(screen.getByRole('alert')).toHaveClass(customClass)
  })

  it('다크 모드 클래스를 포함한다', () => {
    render(<AIError error={mockError} />)
    
    const alertElement = screen.getByRole('alert')
    expect(alertElement).toHaveClass('dark:bg-red-950/20')
  })
})
