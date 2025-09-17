// __tests__/components/note-summary.test.tsx
// 노트 요약 컴포넌트 테스트
// 요약 표시, 편집, 재생성 기능의 UI 동작을 검증하기 위해 존재
// 사용자 상호작용과 서버 액션 호출의 정확성을 보장

import { describe, test, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NoteSummary } from '@/components/notes/note-summary'

// Mock server actions
vi.mock('@/lib/ai/actions', () => ({
  generateSummaryForNote: vi.fn(),
  regenerateSummaryForNote: vi.fn(),
  updateNoteSummaryManually: vi.fn()
}))

// Mock toast
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn()
  }
}))

describe('NoteSummary Component', () => {
  const mockNoteId = 'test-note-id'
  const mockSummary = `• React와 Next.js를 사용한 웹 애플리케이션 개발
• 컴포넌트 기반 아키텍처로 재사용 가능한 UI 구현
• 서버 사이드 렌더링을 통한 성능 최적화
• TypeScript를 활용한 타입 안전성 확보`

  beforeEach(() => {
    vi.clearAllMocks()
  })

  test('should render summary correctly', () => {
    render(
      <NoteSummary
        noteId={mockNoteId}
        summary={mockSummary}
        editable={true}
      />
    )

    expect(screen.getByText('요약')).toBeInTheDocument()
    expect(screen.getByText('React와 Next.js를 사용한 웹 애플리케이션 개발')).toBeInTheDocument()
    expect(screen.getByText('컴포넌트 기반 아키텍처로 재사용 가능한 UI 구현')).toBeInTheDocument()
    expect(screen.getByText('서버 사이드 렌더링을 통한 성능 최적화')).toBeInTheDocument()
    expect(screen.getByText('TypeScript를 활용한 타입 안전성 확보')).toBeInTheDocument()
  })

  test('should show loading state', () => {
    render(
      <NoteSummary
        noteId={mockNoteId}
        summary={null}
        isLoading={true}
        editable={true}
      />
    )

    expect(screen.getByText('요약 생성 중...')).toBeInTheDocument()
  })

  test('should show empty state when no summary', () => {
    render(
      <NoteSummary
        noteId={mockNoteId}
        summary={null}
        editable={true}
      />
    )

    expect(screen.getByText('요약이 없습니다.')).toBeInTheDocument()
    expect(screen.getByText('요약 생성')).toBeInTheDocument()
  })

  test('should generate summary when generate button is clicked', async () => {
    const user = userEvent.setup()
    const { generateSummaryForNote } = await import('@/lib/ai/actions')
    
    vi.mocked(generateSummaryForNote).mockResolvedValue({ 
      success: true, 
      summary: mockSummary 
    })

    render(
      <NoteSummary
        noteId={mockNoteId}
        summary={null}
        editable={true}
      />
    )

    const generateButton = screen.getByText('요약 생성')
    await user.click(generateButton)

    await waitFor(() => {
      expect(generateSummaryForNote).toHaveBeenCalledWith(mockNoteId, 'current-user-id')
    })
  })

  test('should open edit dialog when edit button is clicked', async () => {
    const user = userEvent.setup()
    
    render(
      <NoteSummary
        noteId={mockNoteId}
        summary={mockSummary}
        editable={true}
      />
    )

    const editButton = screen.getByText('편집')
    await user.click(editButton)

    expect(screen.getByText('요약 편집')).toBeInTheDocument()
    expect(screen.getByDisplayValue(mockSummary)).toBeInTheDocument()
  })

  test('should update summary when edit form is submitted', async () => {
    const user = userEvent.setup()
    const { updateNoteSummaryManually } = await import('@/lib/ai/actions')
    
    vi.mocked(updateNoteSummaryManually).mockResolvedValue({ success: true })

    render(
      <NoteSummary
        noteId={mockNoteId}
        summary={mockSummary}
        editable={true}
      />
    )

    const editButton = screen.getByText('편집')
    await user.click(editButton)

    const textarea = screen.getByDisplayValue(mockSummary)
    await user.clear(textarea)
    await user.type(textarea, '새로운 요약 내용')

    const saveButton = screen.getByText('저장')
    await user.click(saveButton)

    await waitFor(() => {
      expect(updateNoteSummaryManually).toHaveBeenCalledWith(mockNoteId, '새로운 요약 내용', 'current-user-id')
    })
  })

  test('should regenerate summary when regenerate button is clicked', async () => {
    const user = userEvent.setup()
    const { regenerateSummaryForNote } = await import('@/lib/ai/actions')
    
    vi.mocked(regenerateSummaryForNote).mockResolvedValue({ 
      success: true, 
      summary: '새로운 요약' 
    })

    render(
      <NoteSummary
        noteId={mockNoteId}
        summary={mockSummary}
        editable={true}
      />
    )

    const regenerateButton = screen.getByText('재생성')
    await user.click(regenerateButton)

    await waitFor(() => {
      expect(regenerateSummaryForNote).toHaveBeenCalledWith(mockNoteId, 'current-user-id')
    })
  })

  test('should not show edit buttons when not editable', () => {
    render(
      <NoteSummary
        noteId={mockNoteId}
        summary={mockSummary}
        editable={false}
      />
    )

    expect(screen.queryByText('편집')).not.toBeInTheDocument()
    expect(screen.queryByText('재생성')).not.toBeInTheDocument()
    expect(screen.queryByText('요약 생성')).not.toBeInTheDocument()
  })

  test('should cancel edit when cancel button is clicked', async () => {
    const user = userEvent.setup()

    render(
      <NoteSummary
        noteId={mockNoteId}
        summary={mockSummary}
        editable={true}
      />
    )

    const editButton = screen.getByText('편집')
    await user.click(editButton)

    const textarea = screen.getByDisplayValue(mockSummary)
    await user.type(textarea, '추가 텍스트')

    const cancelButton = screen.getByText('취소')
    await user.click(cancelButton)

    expect(screen.queryByText('요약 편집')).not.toBeInTheDocument()
  })

  test('should disable buttons during loading', () => {
    render(
      <NoteSummary
        noteId={mockNoteId}
        summary={mockSummary}
        isLoading={true}
        editable={true}
      />
    )

    const editButton = screen.getByText('편집')
    const regenerateButton = screen.getByText('재생성')

    expect(editButton).toBeDisabled()
    expect(regenerateButton).toBeDisabled()
  })

  test('should show character count in edit dialog', async () => {
    const user = userEvent.setup()

    render(
      <NoteSummary
        noteId={mockNoteId}
        summary={mockSummary}
        editable={true}
      />
    )

    const editButton = screen.getByText('편집')
    await user.click(editButton)

    expect(screen.getByText(/\/2000자/)).toBeInTheDocument()
  })

  test('should validate summary length', async () => {
    const user = userEvent.setup()
    const { updateNoteSummaryManually } = await import('@/lib/ai/actions')
    
    vi.mocked(updateNoteSummaryManually).mockResolvedValue({ 
      success: false, 
      error: '요약은 2,000자 이내로 입력해주세요.' 
    })

    render(
      <NoteSummary
        noteId={mockNoteId}
        summary={mockSummary}
        editable={true}
      />
    )

    const editButton = screen.getByText('편집')
    await user.click(editButton)

    const textarea = screen.getByDisplayValue(mockSummary)
    await user.clear(textarea)
    await user.type(textarea, 'a'.repeat(2001)) // 2001자

    const saveButton = screen.getByText('저장')
    await user.click(saveButton)

    await waitFor(() => {
      expect(updateNoteSummaryManually).toHaveBeenCalledWith(mockNoteId, 'a'.repeat(2001), 'current-user-id')
    })
  })
})
