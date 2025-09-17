// __tests__/components/note-tags.test.tsx
// 노트 태그 컴포넌트 테스트
// 태그 표시, 추가, 삭제, 재생성 기능의 UI 동작을 검증하기 위해 존재
// 사용자 상호작용과 서버 액션 호출의 정확성을 보장

import { describe, test, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NoteTags } from '@/components/notes/note-tags'

// Mock server actions
vi.mock('@/lib/ai/actions', () => ({
  addTagToNote: vi.fn(),
  removeTagFromNote: vi.fn(),
  regenerateTagsForNote: vi.fn()
}))

// Mock toast
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn()
  }
}))

describe('NoteTags Component', () => {
  const mockNoteId = 'test-note-id'
  const mockTags = [
    { id: 'tag1', name: 'react' },
    { id: 'tag2', name: 'typescript' },
    { id: 'tag3', name: 'nextjs' }
  ]

  beforeEach(() => {
    vi.clearAllMocks()
  })

  test('should render tags correctly', () => {
    render(
      <NoteTags
        noteId={mockNoteId}
        tags={mockTags}
        editable={true}
      />
    )

    expect(screen.getByText('태그')).toBeInTheDocument()
    expect(screen.getByText('react')).toBeInTheDocument()
    expect(screen.getByText('typescript')).toBeInTheDocument()
    expect(screen.getByText('nextjs')).toBeInTheDocument()
  })

  test('should show loading state', () => {
    render(
      <NoteTags
        noteId={mockNoteId}
        tags={[]}
        isLoading={true}
        editable={true}
      />
    )

    expect(screen.getByText('태그 생성 중...')).toBeInTheDocument()
  })

  test('should show empty state when no tags', () => {
    render(
      <NoteTags
        noteId={mockNoteId}
        tags={[]}
        editable={true}
      />
    )

    expect(screen.getByText('태그가 없습니다.')).toBeInTheDocument()
  })

  test('should open add tag dialog when add button is clicked', async () => {
    const user = userEvent.setup()
    
    render(
      <NoteTags
        noteId={mockNoteId}
        tags={mockTags}
        editable={true}
      />
    )

    const addButton = screen.getByText('추가')
    await user.click(addButton)

    expect(screen.getByText('태그 추가')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('태그명을 입력하세요')).toBeInTheDocument()
  })

  test('should add tag when form is submitted', async () => {
    const user = userEvent.setup()
    const { addTagToNote } = await import('@/lib/ai/actions')
    
    vi.mocked(addTagToNote).mockResolvedValue({ success: true })

    render(
      <NoteTags
        noteId={mockNoteId}
        tags={mockTags}
        editable={true}
      />
    )

    const addButton = screen.getByText('추가')
    await user.click(addButton)

    const input = screen.getByPlaceholderText('태그명을 입력하세요')
    await user.type(input, 'new-tag')

    const submitButton = screen.getByText('추가')
    await user.click(submitButton)

    await waitFor(() => {
      expect(addTagToNote).toHaveBeenCalledWith(mockNoteId, 'new-tag')
    })
  })

  test('should remove tag when delete button is clicked', async () => {
    const user = userEvent.setup()
    const { removeTagFromNote } = await import('@/lib/ai/actions')
    
    vi.mocked(removeTagFromNote).mockResolvedValue({ success: true })

    render(
      <NoteTags
        noteId={mockNoteId}
        tags={mockTags}
        editable={true}
      />
    )

    const deleteButtons = screen.getAllByLabelText(/태그 삭제/)
    await user.click(deleteButtons[0])

    await waitFor(() => {
      expect(removeTagFromNote).toHaveBeenCalledWith(mockNoteId, 'tag1')
    })
  })

  test('should regenerate tags when regenerate button is clicked', async () => {
    const user = userEvent.setup()
    const { regenerateTagsForNote } = await import('@/lib/ai/actions')
    
    vi.mocked(regenerateTagsForNote).mockResolvedValue({ 
      success: true, 
      tags: ['new-tag1', 'new-tag2'] 
    })

    render(
      <NoteTags
        noteId={mockNoteId}
        tags={mockTags}
        editable={true}
      />
    )

    const regenerateButton = screen.getByText('재생성')
    await user.click(regenerateButton)

    await waitFor(() => {
      expect(regenerateTagsForNote).toHaveBeenCalledWith(mockNoteId, 'current-user-id')
    })
  })

  test('should not show edit buttons when not editable', () => {
    render(
      <NoteTags
        noteId={mockNoteId}
        tags={mockTags}
        editable={false}
      />
    )

    expect(screen.queryByText('추가')).not.toBeInTheDocument()
    expect(screen.queryByText('재생성')).not.toBeInTheDocument()
    
    // Delete buttons should not be visible
    const deleteButtons = screen.queryAllByLabelText(/태그 삭제/)
    expect(deleteButtons).toHaveLength(0)
  })

  test('should handle keyboard shortcuts in add tag dialog', async () => {
    const user = userEvent.setup()
    const { addTagToNote } = await import('@/lib/ai/actions')
    
    vi.mocked(addTagToNote).mockResolvedValue({ success: true })

    render(
      <NoteTags
        noteId={mockNoteId}
        tags={mockTags}
        editable={true}
      />
    )

    const addButton = screen.getByText('추가')
    await user.click(addButton)

    const input = screen.getByPlaceholderText('태그명을 입력하세요')
    await user.type(input, 'keyboard-tag')
    await user.keyboard('{Enter}')

    await waitFor(() => {
      expect(addTagToNote).toHaveBeenCalledWith(mockNoteId, 'keyboard-tag')
    })
  })

  test('should cancel dialog when escape key is pressed', async () => {
    const user = userEvent.setup()

    render(
      <NoteTags
        noteId={mockNoteId}
        tags={mockTags}
        editable={true}
      />
    )

    const addButton = screen.getByText('추가')
    await user.click(addButton)

    const input = screen.getByPlaceholderText('태그명을 입력하세요')
    await user.type(input, 'test')
    await user.keyboard('{Escape}')

    expect(screen.queryByText('태그 추가')).not.toBeInTheDocument()
  })

  test('should disable buttons during loading', () => {
    render(
      <NoteTags
        noteId={mockNoteId}
        tags={mockTags}
        isLoading={true}
        editable={true}
      />
    )

    const addButton = screen.getByText('추가')
    const regenerateButton = screen.getByText('재생성')

    expect(addButton).toBeDisabled()
    expect(regenerateButton).toBeDisabled()
  })
})
