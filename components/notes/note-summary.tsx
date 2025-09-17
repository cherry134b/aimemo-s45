// components/notes/note-summary.tsx
// 노트 요약 표시 및 관리 컴포넌트
// AI 생성 요약을 표시하고 재생성, 수동 편집 기능을 제공하기 위해 존재
// 요약 표시, 편집, 재생성 기능을 포함하여 사용자가 요약을 효율적으로 관리할 수 있도록 함

'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Loader2, FileText, Edit3, Check, X, Copy } from 'lucide-react'
import { generateSummaryForNote, regenerateSummaryForNote, updateNoteSummaryManually } from '@/lib/ai/actions'
import { RegenerateButton } from './regenerate-button'
import { useAIProcessing } from '@/lib/ai/hooks/useAIProcessing'
import { AIProcessingStatus } from '@/lib/ai/types'
import { toast } from 'sonner'

interface NoteSummaryProps {
  noteId: string
  summary: string | null
  isLoading?: boolean
  editable?: boolean
  onSummaryChange?: (summary: string | null) => void
}

export function NoteSummary({ 
  noteId, 
  summary, 
  isLoading = false, 
  editable = true,
  onSummaryChange 
}: NoteSummaryProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editSummary, setEditSummary] = useState(summary || '')
  const [showEditDialog, setShowEditDialog] = useState(false)
  
  // AI 처리 상태 관리
  const aiProcessing = useAIProcessing('summary')

  const handleGenerateSummary = async () => {
    aiProcessing.startProcessing()
    try {
      const result = await generateSummaryForNote(noteId, 'current-user-id') // TODO: 실제 사용자 ID 사용
      
      if (result.success) {
        toast.success('요약이 생성되었습니다.')
        onSummaryChange?.(result.summary || null)
        aiProcessing.completeProcessing()
      } else {
        const error = new Error(result.error || '요약 생성에 실패했습니다.')
        aiProcessing.handleError(error)
        toast.error(result.error || '요약 생성에 실패했습니다.')
      }
    } catch (error) {
      const err = error instanceof Error ? error : new Error('요약 생성 중 오류가 발생했습니다.')
      aiProcessing.handleError(err)
      toast.error('요약 생성 중 오류가 발생했습니다.')
    }
  }

  const handleRegenerateSummary = async () => {
    aiProcessing.startProcessing()
    try {
      const result = await regenerateSummaryForNote(noteId, 'current-user-id') // TODO: 실제 사용자 ID 사용
      
      if (result.success) {
        toast.success('요약이 재생성되었습니다.')
        onSummaryChange?.(result.summary || null)
        aiProcessing.completeProcessing()
      } else {
        const error = new Error(result.error || '요약 재생성에 실패했습니다.')
        aiProcessing.handleError(error)
        toast.error(result.error || '요약 재생성에 실패했습니다.')
      }
    } catch (error) {
      const err = error instanceof Error ? error : new Error('요약 재생성 중 오류가 발생했습니다.')
      aiProcessing.handleError(err)
      toast.error('요약 재생성 중 오류가 발생했습니다.')
    }
  }

  const handleEditSummary = async () => {
    if (!editSummary.trim()) {
      toast.error('요약을 입력해주세요.')
      return
    }

    setIsEditing(true)
    try {
      const result = await updateNoteSummaryManually(noteId, editSummary, 'current-user-id') // TODO: 실제 사용자 ID 사용
      
      if (result.success) {
        toast.success('요약이 업데이트되었습니다.')
        onSummaryChange?.(editSummary.trim())
        setShowEditDialog(false)
      } else {
        toast.error(result.error || '요약 업데이트에 실패했습니다.')
      }
    } catch {
      toast.error('요약 업데이트 중 오류가 발생했습니다.')
    } finally {
      setIsEditing(false)
    }
  }

  const handleCancelEdit = () => {
    setEditSummary(summary || '')
    setShowEditDialog(false)
  }

  const handleCopySummary = async () => {
    if (!summary) return
    
    try {
      await navigator.clipboard.writeText(summary)
      toast.success('요약이 클립보드에 복사되었습니다.')
    } catch (error) { // eslint-disable-line @typescript-eslint/no-unused-vars
      // 클립보드 API가 지원되지 않는 경우 대체 방법
      const textArea = document.createElement('textarea')
      textArea.value = summary
      document.body.appendChild(textArea)
      textArea.select()
      document.execCommand('copy')
      document.body.removeChild(textArea)
      toast.success('요약이 클립보드에 복사되었습니다.')
    }
  }

  const handleEditDialogOpen = (open: boolean) => {
    if (open) {
      setEditSummary(summary || '')
    }
    setShowEditDialog(open)
  }

  const formatSummary = (summaryText: string) => {
    return summaryText.split('\n').map((line, index) => (
      <div key={index} className="flex items-start gap-2">
        <span className="text-muted-foreground mt-1">•</span>
        <span className="flex-1">{line.trim()}</span>
      </div>
    ))
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium flex items-center gap-2">
          <FileText className="h-4 w-4" />
          요약
        </Label>
        
        {editable && (
          <div className="flex items-center gap-2">
            {!summary && (
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleGenerateSummary}
                disabled={isLoading || aiProcessing.state.status === AIProcessingStatus.LOADING}
              >
                {aiProcessing.state.status === AIProcessingStatus.LOADING ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                    생성 중...
                  </>
                ) : (
                  '요약 생성'
                )}
              </Button>
            )}

            {summary && (
              <>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleCopySummary}
                  disabled={isLoading}
                  title="요약 복사"
                >
                  <Copy className="h-4 w-4 mr-1" />
                  복사
                </Button>

                <Dialog open={showEditDialog} onOpenChange={handleEditDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm" disabled={isLoading}>
                      <Edit3 className="h-4 w-4 mr-1" />
                      편집
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-2xl">
                    <DialogHeader>
                      <DialogTitle>요약 편집</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="summary">요약 내용</Label>
                        <Textarea
                          id="summary"
                          value={editSummary}
                          onChange={(e) => setEditSummary(e.target.value)}
                          placeholder="요약을 입력하세요..."
                          className="min-h-[200px]"
                          maxLength={2000}
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          {editSummary.length}/2000자
                        </p>
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button 
                          variant="outline" 
                          onClick={handleCancelEdit}
                          disabled={isEditing}
                        >
                          <X className="h-4 w-4 mr-1" />
                          취소
                        </Button>
                        <Button 
                          onClick={handleEditSummary}
                          disabled={!editSummary.trim() || isEditing}
                        >
                          {isEditing ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              저장 중...
                            </>
                          ) : (
                            <>
                              <Check className="h-4 w-4 mr-1" />
                              저장
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>

                <RegenerateButton
                  type="summary"
                  noteId={noteId}
                  onRegenerate={handleRegenerateSummary}
                  isLoading={aiProcessing.state.status === AIProcessingStatus.LOADING}
                  disabled={isLoading}
                />
              </>
            )}
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          요약 생성 중...
        </div>
      ) : summary ? (
        <div 
          className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 space-y-2 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          onClick={handleCopySummary}
          title="클릭하여 요약 복사"
        >
          {formatSummary(summary)}
        </div>
      ) : (
        <p className="text-sm text-gray-500 italic">요약이 없습니다.</p>
      )}
    </div>
  )
}
