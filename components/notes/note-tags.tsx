// components/notes/note-tags.tsx
// 노트 태그 표시 및 관리 컴포넌트
// AI 생성 태그와 수동 추가 태그를 표시하고 관리 기능을 제공하기 위해 존재
// 태그 추가, 삭제, 재생성 기능을 포함하여 사용자가 태그를 효율적으로 관리할 수 있도록 함

'use client'

import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Plus, X, Loader2, Tag } from 'lucide-react'
import { addTagToNote, removeTagFromNote, regenerateTagsForNote } from '@/lib/ai/actions'
import { RegenerateButton } from './regenerate-button'
import { useAIProcessing } from '@/lib/ai/hooks/useAIProcessing'
import { AIProcessingStatus } from '@/lib/ai/types'
import { toast } from 'sonner'

interface Tag {
  id: string
  name: string
}

interface NoteTagsProps {
  noteId: string
  tags: Tag[]
  isLoading?: boolean
  editable?: boolean
  onTagsChange?: (tags: Tag[]) => void
}

export function NoteTags({ 
  noteId, 
  tags, 
  isLoading = false, 
  editable = true,
  onTagsChange 
}: NoteTagsProps) {
  const [isAddingTag, setIsAddingTag] = useState(false)
  const [newTagName, setNewTagName] = useState('')
  const [showAddDialog, setShowAddDialog] = useState(false)
  
  // AI 처리 상태 관리
  const aiProcessing = useAIProcessing('tags')

  const handleAddTag = async () => {
    if (!newTagName.trim()) return

    setIsAddingTag(true)
    try {
      const result = await addTagToNote(noteId, newTagName.trim(), 'current-user-id') // TODO: 실제 사용자 ID 사용
      
      if (result.success) {
        toast.success('태그가 추가되었습니다.')
        setNewTagName('')
        setShowAddDialog(false)
        // 태그 목록 새로고침을 위해 부모 컴포넌트에 알림
        onTagsChange?.(tags)
      } else {
        toast.error(result.error || '태그 추가에 실패했습니다.')
      }
    } catch {
      toast.error('태그 추가 중 오류가 발생했습니다.')
    } finally {
      setIsAddingTag(false)
    }
  }

  const handleRemoveTag = async (tagName: string) => {
    try {
      const result = await removeTagFromNote(noteId, tagName, 'current-user-id') // TODO: 실제 사용자 ID 사용
      
      if (result.success) {
        toast.success('태그가 삭제되었습니다.')
        // 태그 목록 새로고침을 위해 부모 컴포넌트에 알림
        onTagsChange?.(tags.filter(tag => tag.name !== tagName))
      } else {
        toast.error(result.error || '태그 삭제에 실패했습니다.')
      }
    } catch {
      toast.error('태그 삭제 중 오류가 발생했습니다.')
    }
  }

  const handleRegenerateTags = async () => {
    aiProcessing.startProcessing()
    try {
      const result = await regenerateTagsForNote(noteId, 'current-user-id') // TODO: 실제 사용자 ID 사용
      
      if (result.success) {
        toast.success('태그가 재생성되었습니다.')
        // 태그 목록 새로고침을 위해 부모 컴포넌트에 알림
        onTagsChange?.([])
        aiProcessing.completeProcessing()
      } else {
        const error = new Error(result.error || '태그 재생성에 실패했습니다.')
        aiProcessing.handleError(error)
        toast.error(result.error || '태그 재생성에 실패했습니다.')
      }
    } catch (error) {
      const err = error instanceof Error ? error : new Error('태그 재생성 중 오류가 발생했습니다.')
      aiProcessing.handleError(err)
      toast.error('태그 재생성 중 오류가 발생했습니다.')
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleAddTag()
    } else if (e.key === 'Escape') {
      setShowAddDialog(false)
      setNewTagName('')
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium flex items-center gap-2">
          <Tag className="h-4 w-4" />
          태그
        </Label>
        
        {editable && (
          <div className="flex items-center gap-2">
            <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" disabled={isLoading}>
                  <Plus className="h-4 w-4 mr-1" />
                  추가
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>태그 추가</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="tagName">태그명</Label>
                    <Input
                      id="tagName"
                      value={newTagName}
                      onChange={(e) => setNewTagName(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="태그명을 입력하세요"
                      maxLength={50}
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button 
                      variant="outline" 
                      onClick={() => setShowAddDialog(false)}
                    >
                      취소
                    </Button>
                    <Button 
                      onClick={handleAddTag}
                      disabled={!newTagName.trim() || isAddingTag}
                    >
                      {isAddingTag ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          추가 중...
                        </>
                      ) : (
                        '추가'
                      )}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            <RegenerateButton
              type="tags"
              noteId={noteId}
              onRegenerate={handleRegenerateTags}
              isLoading={aiProcessing.state.status === AIProcessingStatus.LOADING}
              disabled={isLoading}
            />
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          태그 생성 중...
        </div>
      ) : tags.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <Badge 
              key={tag.id} 
              variant="secondary" 
              className="text-xs flex items-center gap-1"
            >
              {tag.name}
              {editable && (
                <button
                  onClick={() => handleRemoveTag(tag.name)}
                  className="ml-1 hover:text-red-600 transition-colors"
                  aria-label={`${tag.name} 태그 삭제`}
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </Badge>
          ))}
        </div>
      ) : (
        <p className="text-sm text-gray-500 italic">태그가 없습니다.</p>
      )}
    </div>
  )
}
