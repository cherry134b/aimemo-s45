// components/ui/ai-loading.tsx
// AI 처리 로딩 상태 표시 컴포넌트
// AI 요약/태그 생성 중 로딩 상태를 시각적으로 표시하고 진행률을 보여줌
// 사용자가 AI 처리 진행 상황을 명확히 파악할 수 있도록 하기 위해 존재

import React from 'react'
import { Loader2 } from 'lucide-react'

/**
 * AI 로딩 컴포넌트 Props
 */
interface AILoadingProps {
  type: 'summary' | 'tags'
  progress?: number
  estimatedDuration?: number
  message?: string
  className?: string
}

/**
 * AI 로딩 컴포넌트
 */
export function AILoading({ 
  type, 
  progress, 
  estimatedDuration, 
  message,
  className = ''
}: AILoadingProps) {
  const getTypeLabel = () => {
    return type === 'summary' ? '요약' : '태그'
  }

  const getEstimatedTimeText = () => {
    if (!estimatedDuration) return null
    
    const seconds = Math.ceil(estimatedDuration / 1000)
    return `예상 소요 시간: ${seconds}초`
  }

  return (
    <div 
      className={`flex items-center space-x-3 p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-800 ${className}`}
      role="status"
      aria-live="polite"
      aria-label={`AI ${getTypeLabel()} 생성 중`}
    >
      {/* 로딩 스피너 */}
      <div className="flex-shrink-0">
        <Loader2 className="h-6 w-6 text-blue-600 dark:text-blue-400 animate-spin" />
      </div>

      {/* 메인 콘텐츠 */}
      <div className="flex-1 min-w-0">
        {/* 메인 메시지 */}
        <p className="text-sm font-medium text-blue-900 dark:text-blue-100">
          {message || `AI ${getTypeLabel()} 생성 중...`}
        </p>

        {/* 진행률 바 */}
        {progress !== undefined && (
          <div className="mt-2">
            <div className="bg-blue-200 dark:bg-blue-800 rounded-full h-2 overflow-hidden">
              <div 
                className="bg-blue-600 dark:bg-blue-400 h-2 rounded-full transition-all duration-300 ease-out"
                style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
                aria-label={`진행률 ${progress}%`}
              />
            </div>
            <p className="text-xs text-blue-700 dark:text-blue-300 mt-1">
              {progress}% 완료
            </p>
          </div>
        )}

        {/* 예상 소요 시간 */}
        {estimatedDuration && (
          <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
            {getEstimatedTimeText()}
          </p>
        )}

        {/* 타임아웃 안내 */}
        <div className="mt-2">
          <p className="text-xs text-blue-500 dark:text-blue-400">
            최대 대기 시간: 30초 (타임아웃 시 자동 재시도)
          </p>
        </div>
      </div>
    </div>
  )
}
