// __tests__/components/ai-loading.test.tsx
// AI 로딩 컴포넌트 테스트
// 로딩 상태 표시, 진행률 표시, 접근성 속성 검증
// 컴포넌트의 정확한 렌더링과 사용자 경험을 보장하기 위해 존재

import React from 'react'
import { render, screen } from '@testing-library/react'
import { AILoading } from '@/components/ui/ai-loading'

describe('AILoading', () => {
  it('요약 생성 로딩 상태를 올바르게 렌더링한다', () => {
    render(<AILoading type="summary" />)
    
    expect(screen.getByText('AI 요약 생성 중...')).toBeInTheDocument()
    expect(screen.getByRole('status')).toBeInTheDocument()
    expect(screen.getByLabelText('AI 요약 생성 중')).toBeInTheDocument()
  })

  it('태그 생성 로딩 상태를 올바르게 렌더링한다', () => {
    render(<AILoading type="tags" />)
    
    expect(screen.getByText('AI 태그 생성 중...')).toBeInTheDocument()
    expect(screen.getByLabelText('AI 태그 생성 중')).toBeInTheDocument()
  })

  it('커스텀 메시지를 표시한다', () => {
    const customMessage = '처리 중입니다...'
    render(<AILoading type="summary" message={customMessage} />)
    
    expect(screen.getByText(customMessage)).toBeInTheDocument()
  })

  it('진행률을 올바르게 표시한다', () => {
    render(<AILoading type="summary" progress={75} />)
    
    expect(screen.getByText('75% 완료')).toBeInTheDocument()
    expect(screen.getByLabelText('진행률 75%')).toBeInTheDocument()
  })

  it('예상 소요 시간을 표시한다', () => {
    render(<AILoading type="summary" estimatedDuration={5000} />)
    
    expect(screen.getByText('예상 소요 시간: 5초')).toBeInTheDocument()
  })

  it('진행률이 0%일 때 올바르게 표시한다', () => {
    render(<AILoading type="summary" progress={0} />)
    
    expect(screen.getByText('0% 완료')).toBeInTheDocument()
  })

  it('진행률이 100%일 때 올바르게 표시한다', () => {
    render(<AILoading type="summary" progress={100} />)
    
    expect(screen.getByText('100% 완료')).toBeInTheDocument()
  })

  it('진행률이 범위를 벗어날 때 올바르게 제한한다', () => {
    const { rerender } = render(<AILoading type="summary" progress={150} />)
    expect(screen.getByText('100% 완료')).toBeInTheDocument()

    rerender(<AILoading type="summary" progress={-10} />)
    expect(screen.getByText('0% 완료')).toBeInTheDocument()
  })

  it('타임아웃 안내 메시지를 표시한다', () => {
    render(<AILoading type="summary" />)
    
    expect(screen.getByText('최대 대기 시간: 30초 (타임아웃 시 자동 재시도)')).toBeInTheDocument()
  })

  it('접근성 속성을 올바르게 설정한다', () => {
    render(<AILoading type="summary" />)
    
    const statusElement = screen.getByRole('status')
    expect(statusElement).toHaveAttribute('aria-live', 'polite')
    expect(statusElement).toHaveAttribute('aria-label', 'AI 요약 생성 중')
  })

  it('커스텀 클래스를 적용한다', () => {
    const customClass = 'custom-loading'
    render(<AILoading type="summary" className={customClass} />)
    
    expect(screen.getByRole('status')).toHaveClass(customClass)
  })

  it('다크 모드 클래스를 포함한다', () => {
    render(<AILoading type="summary" />)
    
    const statusElement = screen.getByRole('status')
    expect(statusElement).toHaveClass('dark:bg-blue-950/20')
  })
})
