// components/notes/summary-preview.tsx
// 요약 미리보기 컴포넌트
// 노트 목록에서 요약을 간단하게 표시하기 위한 컴포넌트
// 긴 요약을 적절한 길이로 잘라서 표시하고 클릭 시 전체 요약을 볼 수 있도록 함

'use client'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { FileText, ChevronDown, Copy } from 'lucide-react'
import { toast } from 'sonner'

interface SummaryPreviewProps {
  summary: string | null
  maxLength?: number
  className?: string
}

export function SummaryPreview({ 
  summary, 
  maxLength = 100,
  className = ''
}: SummaryPreviewProps) {

  if (!summary) {
    return (
      <div className={`text-sm text-muted-foreground italic ${className}`}>
        요약이 없습니다.
      </div>
    )
  }

  const formatSummary = (summaryText: string) => {
    return summaryText.split('\n').map((line, index) => (
      <div key={index} className="flex items-start gap-2">
        <span className="text-muted-foreground mt-1 text-xs">•</span>
        <span className="flex-1 text-sm">{line.trim()}</span>
      </div>
    ))
  }

  const truncateSummary = (text: string, maxLength: number) => {
    if (text.length <= maxLength) return text
    
    // 불릿 포인트 단위로 자르기
    const lines = text.split('\n')
    let result = ''
    let currentLength = 0
    
    for (const line of lines) {
      if (currentLength + line.length > maxLength) {
        result += '...'
        break
      }
      result += line + '\n'
      currentLength += line.length + 1
    }
    
    return result.trim()
  }

  const truncatedSummary = truncateSummary(summary, maxLength)
  const isTruncated = summary.length > maxLength

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(summary)
      toast.success('요약이 클립보드에 복사되었습니다.')
    } catch {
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

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex items-center gap-2">
        <FileText className="h-3 w-3 text-muted-foreground" />
        <span className="text-xs font-medium text-muted-foreground">요약</span>
      </div>
      
      <div 
        className="text-sm text-gray-700 dark:text-gray-300 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 rounded p-2 transition-colors"
        onClick={handleCopySummary}
        title="클릭하여 요약 복사"
      >
        {formatSummary(truncatedSummary)}
      </div>

      {isTruncated && (
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="ghost" size="sm" className="h-6 px-2 text-xs">
              전체 보기
              <ChevronDown className="h-3 w-3 ml-1" />
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>전체 요약</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div 
                className="space-y-2 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 rounded p-3 transition-colors"
                onClick={handleCopySummary}
                title="클릭하여 요약 복사"
              >
                {formatSummary(summary)}
              </div>
              <div className="flex justify-end">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleCopySummary}
                  className="text-xs"
                >
                  <Copy className="h-3 w-3 mr-1" />
                  복사
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
