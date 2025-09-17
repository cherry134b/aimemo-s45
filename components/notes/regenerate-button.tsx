// components/notes/regenerate-button.tsx
// 재생성 버튼 컴포넌트
// AI 결과 재생성 기능을 위한 재사용 가능한 버튼 컴포넌트
// 확인 다이얼로그와 로딩 상태를 포함하여 사용자 경험을 개선하기 위해 존재

'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { RefreshCw, Loader2 } from 'lucide-react'

interface RegenerateButtonProps {
  type: 'summary' | 'tags'
  noteId: string
  onRegenerate: (type: 'summary' | 'tags') => Promise<void>
  isLoading: boolean
  disabled?: boolean
  className?: string
}

export function RegenerateButton({
  type,
  noteId, // eslint-disable-line @typescript-eslint/no-unused-vars
  onRegenerate,
  isLoading,
  disabled = false,
  className = ''
}: RegenerateButtonProps) {
  const [showConfirm, setShowConfirm] = useState(false)

  const handleRegenerate = async () => {
    setShowConfirm(true)
  }

  const confirmRegenerate = async () => {
    setShowConfirm(false)
    await onRegenerate(type)
  }

  const typeLabel = type === 'summary' ? '요약' : '태그'

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={handleRegenerate}
        disabled={disabled || isLoading}
        className={`text-gray-600 hover:text-gray-800 ${className}`}
      >
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            재생성 중...
          </>
        ) : (
          <>
            <RefreshCw className="h-4 w-4 mr-2" />
            {typeLabel} 재생성
          </>
        )}
      </Button>

      <Dialog open={showConfirm} onOpenChange={setShowConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>재생성 확인</DialogTitle>
            <DialogDescription>
              {typeLabel}을(를) 재생성하시겠습니까?
              <br />
              현재 결과가 새로운 결과로 교체됩니다.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConfirm(false)}>
              취소
            </Button>
            <Button onClick={confirmRegenerate}>
              재생성
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
