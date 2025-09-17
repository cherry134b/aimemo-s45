'use client'

import { useState, useEffect, useCallback } from 'react'
import { Input } from '@/components/ui/input'
import { AutoResizeTextarea } from './auto-resize-textarea'
import { SaveStatus } from './save-status'
import { BackButton } from '@/components/ui/back-button'
import { DeleteNoteButton } from './delete-note-button'
import { AITextGeneratorInline } from './ai-text-generator-inline'
import { NoteTags } from './note-tags'
import { NoteSummary } from './note-summary'
import { AIProcessingStatusDisplay } from './ai-processing-status'
import { useAutoSave } from '@/lib/notes/hooks'
import { useAIProcessing } from '@/lib/ai/hooks/useAIProcessing'
import { getNoteTags, generateTagsForNote, generateSummaryForNote } from '@/lib/ai/actions'
import { cn } from '@/lib/utils'
import type { Note } from '@/lib/db/schema/notes'

interface NoteEditorProps {
    note: Note
    className?: string
}

interface Tag {
    id: string
    name: string
}

export function NoteEditor({ note, className }: NoteEditorProps) {
    const [isEditingTitle, setIsEditingTitle] = useState(false)
    const [tags, setTags] = useState<Tag[]>([])
    const [isLoadingTags, setIsLoadingTags] = useState(false)
    const [hasGeneratedTags, setHasGeneratedTags] = useState(false)
    const [summary, setSummary] = useState<string | null>(null)
    const [isLoadingSummary, setIsLoadingSummary] = useState(false)
    const [hasGeneratedSummary, setHasGeneratedSummary] = useState(false)

    // AI 처리 상태 관리
    const summaryAIProcessing = useAIProcessing('summary')
    const tagsAIProcessing = useAIProcessing('tags')

    const {
        title,
        content,
        saveStatus,
        lastSavedAt,
        hasChanges,
        handleTitleChange,
        handleContentChange,
        saveImmediately
    } = useAutoSave({
        noteId: note.id,
        initialTitle: note.title,
        initialContent: note.content || ''
    })

    const loadTags = useCallback(async () => {
        try {
            const result = await getNoteTags(note.id)
            if (result.success && result.tags) {
                setTags(result.tags)
            }
        } catch (error) {
            console.error('Failed to load tags:', error)
        }
    }, [note.id])

    const generateTagsAutomatically = useCallback(async () => {
        if (isLoadingTags) return

        setIsLoadingTags(true)
        try {
            const result = await generateTagsForNote(note.id, note.userId) // 실제 사용자 ID 사용
            if (result.success) {
                setHasGeneratedTags(true)
                await loadTags() // 태그 목록 새로고침
            }
        } catch (error) {
            console.error('Failed to generate tags:', error)
        } finally {
            setIsLoadingTags(false)
        }
    }, [note.id, note.userId, isLoadingTags, loadTags])

    const generateSummaryAutomatically = useCallback(async () => {
        if (isLoadingSummary) return

        setIsLoadingSummary(true)
        try {
            const result = await generateSummaryForNote(note.id, note.userId) // 실제 사용자 ID 사용
            if (result.success) {
                setHasGeneratedSummary(true)
                setSummary(result.summary || null)
            }
        } catch (error) {
            console.error('Failed to generate summary:', error)
        } finally {
            setIsLoadingSummary(false)
        }
    }, [note.id, note.userId, isLoadingSummary])

    // 태그 로드
    useEffect(() => {
        loadTags()
    }, [loadTags])

    // 내용이 변경되고 저장된 후 자동 태그 및 요약 생성
    useEffect(() => {
        if (content && content.trim().length > 0 && saveStatus === 'saved') {
            if (!hasGeneratedTags) {
                generateTagsAutomatically()
            }
            if (!hasGeneratedSummary) {
                generateSummaryAutomatically()
            }
        }
    }, [content, saveStatus, hasGeneratedTags, hasGeneratedSummary, generateTagsAutomatically, generateSummaryAutomatically])

    const handleSummaryChange = (newSummary: string | null) => {
        setSummary(newSummary)
    }

    const handleTagsChange = async (newTags: Tag[]) => {
        setTags(newTags)
        await loadTags() // 서버에서 최신 태그 목록 로드
    }

    const handleTitleClick = () => {
        setIsEditingTitle(true)
    }

    const handleTitleBlur = () => {
        setIsEditingTitle(false)
    }

    const handleTitleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            setIsEditingTitle(false)
        } else if (e.key === 'Escape') {
            setIsEditingTitle(false)
        }
    }

    return (
        <div
            className={cn(
                'min-h-screen bg-gray-50 dark:bg-gray-900',
                className
            )}
        >
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* 헤더 영역 */}
                <div className="flex items-center justify-between mb-6">
                    <BackButton />
                    <div className="flex items-center gap-3">
                        {/* 저장되지 않은 변경사항 알림 */}
                        {hasChanges && saveStatus === 'idle' && (
                            <div className="flex items-center gap-2 px-3 py-2 rounded-md border text-sm font-medium bg-yellow-50 dark:bg-yellow-950/30 text-yellow-700 dark:text-yellow-300 border-yellow-200 dark:border-yellow-800">
                                <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse" />
                                <span>저장되지 않은 변경사항</span>
                            </div>
                        )}
                        
                        <SaveStatus
                            status={saveStatus}
                            lastSavedAt={lastSavedAt}
                            hasChanges={hasChanges}
                            onRetry={saveImmediately}
                        />
                        
                        <DeleteNoteButton
                            noteId={note.id}
                            noteTitle={note.title}
                            variant="outline"
                            size="sm"
                            redirectAfterDelete={true}
                        />
                    </div>
                </div>

                {/* 편집 영역 */}
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                    {/* 제목 영역 */}
                    <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                        {isEditingTitle ? (
                            <Input
                                value={title}
                                onChange={e =>
                                    handleTitleChange(e.target.value)
                                }
                                onBlur={handleTitleBlur}
                                onKeyDown={handleTitleKeyDown}
                                className="text-2xl font-bold border-none p-0 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
                                placeholder="제목을 입력하세요"
                                autoFocus
                            />
                        ) : (
                            <h1
                                onClick={handleTitleClick}
                                className="text-2xl font-bold cursor-text p-2 -m-2 rounded hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                                role="button"
                                tabIndex={0}
                                onKeyDown={e => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                        setIsEditingTitle(true)
                                    }
                                }}
                            >
                                {title || '제목을 클릭하여 편집하세요'}
                            </h1>
                        )}
                    </div>

                    {/* 내용 영역 */}
                    <div className="p-6 space-y-6">
                        <AutoResizeTextarea
                            value={content}
                            onChange={handleContentChange}
                            placeholder="내용을 입력하세요..."
                            className="border-none shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 text-base leading-relaxed"
                            minRows={10}
                            maxRows={50}
                        />
                        
                        {/* AI 텍스트 생성 */}
                        <AITextGeneratorInline
                            currentContent={content}
                            onContentGenerated={(newContent) => {
                                handleContentChange(newContent)
                                saveImmediately()
                            }}
                        />

                        {/* AI 처리 상태 표시 */}
                        <AIProcessingStatusDisplay
                            summaryState={summaryAIProcessing.state}
                            tagsState={tagsAIProcessing.state}
                            onRetrySummary={() => summaryAIProcessing.retry()}
                            onRetryTags={() => tagsAIProcessing.retry()}
                            onDismissSummary={() => summaryAIProcessing.reset()}
                            onDismissTags={() => tagsAIProcessing.reset()}
                        />

                        {/* 요약 섹션 */}
                        <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                            <NoteSummary
                                noteId={note.id}
                                summary={summary}
                                isLoading={isLoadingSummary}
                                editable={true}
                                onSummaryChange={handleSummaryChange}
                            />
                        </div>

                        {/* 태그 섹션 */}
                        <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                            <NoteTags
                                noteId={note.id}
                                tags={tags}
                                isLoading={isLoadingTags}
                                editable={true}
                                onTagsChange={handleTagsChange}
                            />
                        </div>
                    </div>
                </div>

                {/* 키보드 단축키 안내 */}
                <div className="mt-6 text-sm text-muted-foreground text-center">
                    <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded text-xs">
                        {navigator.platform.toLowerCase().includes('mac')
                            ? 'Cmd'
                            : 'Ctrl'}
                    </kbd>
                    {' + '}
                    <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded text-xs">
                        S
                    </kbd>{' '}
                    로 즉시 저장 • 변경사항은 3초 후 자동 저장됩니다
                </div>
            </div>
        </div>
    )
}
