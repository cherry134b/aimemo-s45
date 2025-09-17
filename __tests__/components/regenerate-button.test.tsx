// __tests__/components/regenerate-button.test.tsx
// 재생성 버튼 컴포넌트 테스트
// 재생성 버튼의 상호작용과 확인 다이얼로그 기능을 테스트
// 사용자 경험과 접근성을 검증하기 위해 존재

import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { RegenerateButton } from '@/components/notes/regenerate-button'

// Mock 함수
const mockOnRegenerate = jest.fn()

describe('RegenerateButton', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders regenerate button with correct text', () => {
    render(
      <RegenerateButton
        type="summary"
        noteId="test-note-id"
        onRegenerate={mockOnRegenerate}
        isLoading={false}
      />
    )

    expect(screen.getByText('요약 재생성')).toBeInTheDocument()
  })

  it('renders tags regenerate button with correct text', () => {
    render(
      <RegenerateButton
        type="tags"
        noteId="test-note-id"
        onRegenerate={mockOnRegenerate}
        isLoading={false}
      />
    )

    expect(screen.getByText('태그 재생성')).toBeInTheDocument()
  })

  it('shows loading state when isLoading is true', () => {
    render(
      <RegenerateButton
        type="summary"
        noteId="test-note-id"
        onRegenerate={mockOnRegenerate}
        isLoading={true}
      />
    )

    expect(screen.getByText('재생성 중...')).toBeInTheDocument()
    expect(screen.getByRole('button')).toBeDisabled()
  })

  it('is disabled when disabled prop is true', () => {
    render(
      <RegenerateButton
        type="summary"
        noteId="test-note-id"
        onRegenerate={mockOnRegenerate}
        isLoading={false}
        disabled={true}
      />
    )

    expect(screen.getByRole('button')).toBeDisabled()
  })

  it('opens confirmation dialog when clicked', async () => {
    render(
      <RegenerateButton
        type="summary"
        noteId="test-note-id"
        onRegenerate={mockOnRegenerate}
        isLoading={false}
      />
    )

    const button = screen.getByRole('button')
    fireEvent.click(button)

    await waitFor(() => {
      expect(screen.getByText('재생성 확인')).toBeInTheDocument()
      expect(screen.getByText('요약을(를) 재생성하시겠습니까?')).toBeInTheDocument()
    })
  })

  it('calls onRegenerate when confirmed', async () => {
    render(
      <RegenerateButton
        type="summary"
        noteId="test-note-id"
        onRegenerate={mockOnRegenerate}
        isLoading={false}
      />
    )

    const button = screen.getByRole('button')
    fireEvent.click(button)

    await waitFor(() => {
      expect(screen.getByText('재생성 확인')).toBeInTheDocument()
    })

    const confirmButton = screen.getByText('재생성')
    fireEvent.click(confirmButton)

    await waitFor(() => {
      expect(mockOnRegenerate).toHaveBeenCalledWith('summary')
    })
  })

  it('does not call onRegenerate when cancelled', async () => {
    render(
      <RegenerateButton
        type="summary"
        noteId="test-note-id"
        onRegenerate={mockOnRegenerate}
        isLoading={false}
      />
    )

    const button = screen.getByRole('button')
    fireEvent.click(button)

    await waitFor(() => {
      expect(screen.getByText('재생성 확인')).toBeInTheDocument()
    })

    const cancelButton = screen.getByText('취소')
    fireEvent.click(cancelButton)

    await waitFor(() => {
      expect(screen.queryByText('재생성 확인')).not.toBeInTheDocument()
    })

    expect(mockOnRegenerate).not.toHaveBeenCalled()
  })

  it('shows correct message for tags type', async () => {
    render(
      <RegenerateButton
        type="tags"
        noteId="test-note-id"
        onRegenerate={mockOnRegenerate}
        isLoading={false}
      />
    )

    const button = screen.getByRole('button')
    fireEvent.click(button)

    await waitFor(() => {
      expect(screen.getByText('태그을(를) 재생성하시겠습니까?')).toBeInTheDocument()
    })
  })

  it('applies custom className', () => {
    const customClass = 'custom-class'
    render(
      <RegenerateButton
        type="summary"
        noteId="test-note-id"
        onRegenerate={mockOnRegenerate}
        isLoading={false}
        className={customClass}
      />
    )

    const button = screen.getByRole('button')
    expect(button).toHaveClass(customClass)
  })
})
