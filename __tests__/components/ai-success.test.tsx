// __tests__/components/ai-success.test.tsx
// AI 성공 컴포넌트 테스트
// 성공 메시지 표시, 자동 숨김 기능, 접근성 속성 검증
// 성공 상태에서의 사용자 경험과 피드백을 보장하기 위해 존재

import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { AISuccess } from '@/components/ui/ai-success'

// 타이머 모킹
jest.useFakeTimers()

describe('AISuccess', () => {
  beforeEach(() => {
    jest.clearAllTimers()
  })

  afterEach(() => {
    jest.runOnlyPendingTimers()
    jest.useRealTimers()
    jest.useFakeTimers()
  })

  it('요약 생성 성공 메시지를 올바르게 표시한다', () => {
    render(<AISuccess type="summary" />)
    
    expect(screen.getByText('AI 요약 생성 완료!')).toBeInTheDocument()
    expect(screen.getByLabelText('AI 요약 생성 완료')).toBeInTheDocument()
  })

  it('태그 생성 성공 메시지를 올바르게 표시한다', () => {
    render(<AISuccess type="tags" />)
    
    expect(screen.getByText('AI 태그 생성 완료!')).toBeInTheDocument()
    expect(screen.getByLabelText('AI 태그 생성 완료')).toBeInTheDocument()
  })

  it('닫기 버튼을 표시하고 클릭 시 콜백을 호출한다', () => {
    const onDismiss = jest.fn()
    render(<AISuccess type="summary" onDismiss={onDismiss} />)
    
    const dismissButton = screen.getByLabelText('성공 메시지 닫기')
    expect(dismissButton).toBeInTheDocument()
    
    fireEvent.click(dismissButton)
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })

  it('자동 숨김 기능이 기본적으로 활성화되어 있다', () => {
    const onDismiss = jest.fn()
    render(<AISuccess type="summary" onDismiss={onDismiss} />)
    
    expect(screen.getByText('3초 후 자동으로 사라집니다.')).toBeInTheDocument()
  })

  it('자동 숨김 기능이 비활성화되면 안내 메시지가 표시되지 않는다', () => {
    const onDismiss = jest.fn()
    render(<AISuccess type="summary" onDismiss={onDismiss} autoHide={false} />)
    
    expect(screen.queryByText(/자동으로 사라집니다/)).not.toBeInTheDocument()
  })

  it('커스텀 자동 숨김 지연 시간을 적용한다', () => {
    const onDismiss = jest.fn()
    render(<AISuccess type="summary" onDismiss={onDismiss} autoHideDelay={5000} />)
    
    expect(screen.getByText('5초 후 자동으로 사라집니다.')).toBeInTheDocument()
  })

  it('자동 숨김 타이머가 올바르게 작동한다', async () => {
    const onDismiss = jest.fn()
    render(<AISuccess type="summary" onDismiss={onDismiss} autoHideDelay={1000} />)
    
    // 타이머 실행 전에는 콜백이 호출되지 않음
    expect(onDismiss).not.toHaveBeenCalled()
    
    // 1초 후 타이머 실행
    jest.advanceTimersByTime(1000)
    
    await waitFor(() => {
      expect(onDismiss).toHaveBeenCalledTimes(1)
    })
  })

  it('자동 숨김이 비활성화되면 타이머가 설정되지 않는다', () => {
    const onDismiss = jest.fn()
    render(<AISuccess type="summary" onDismiss={onDismiss} autoHide={false} />)
    
    // 타이머를 진행해도 콜백이 호출되지 않음
    jest.advanceTimersByTime(10000)
    expect(onDismiss).not.toHaveBeenCalled()
  })

  it('onDismiss가 없으면 자동 숨김 타이머가 설정되지 않는다', () => {
    render(<AISuccess type="summary" />)
    
    // 타이머를 진행해도 에러가 발생하지 않음
    expect(() => {
      jest.advanceTimersByTime(10000)
    }).not.toThrow()
  })

  it('컴포넌트 언마운트 시 타이머가 정리된다', () => {
    const onDismiss = jest.fn()
    const { unmount } = render(<AISuccess type="summary" onDismiss={onDismiss} />)
    
    // 컴포넌트 언마운트
    unmount()
    
    // 타이머를 진행해도 콜백이 호출되지 않음
    jest.advanceTimersByTime(10000)
    expect(onDismiss).not.toHaveBeenCalled()
  })

  it('접근성 속성을 올바르게 설정한다', () => {
    render(<AISuccess type="summary" />)
    
    const statusElement = screen.getByRole('status')
    expect(statusElement).toHaveAttribute('aria-live', 'polite')
    expect(statusElement).toHaveAttribute('aria-label', 'AI 요약 생성 완료')
  })

  it('커스텀 클래스를 적용한다', () => {
    const customClass = 'custom-success'
    render(<AISuccess type="summary" className={customClass} />)
    
    expect(screen.getByRole('status')).toHaveClass(customClass)
  })

  it('다크 모드 클래스를 포함한다', () => {
    render(<AISuccess type="summary" />)
    
    const statusElement = screen.getByRole('status')
    expect(statusElement).toHaveClass('dark:bg-green-950/20')
  })

  it('onDismiss가 없어도 정상적으로 렌더링된다', () => {
    render(<AISuccess type="summary" />)
    
    expect(screen.getByText('AI 요약 생성 완료!')).toBeInTheDocument()
    expect(screen.queryByLabelText('성공 메시지 닫기')).not.toBeInTheDocument()
  })
})
