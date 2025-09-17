// components/ui/ai-success.tsx
// AI 처리 성공 상태 표시 컴포넌트
// AI 요약/태그 생성 완료 시 성공 메시지를 표시하고 자동 숨김 기능을 제공
// 사용자에게 작업 완료를 명확히 알리고 만족감을 제공하기 위해 존재

import React, { useEffect } from 'react'
import { CheckCircle, X } from 'lucide-react'

/**
 * AI 성공 컴포넌트 Props
 */
interface AISuccessProps {
  type: 'summary' | 'tags'
  onDismiss?: () => void
  autoHide?: boolean
  autoHideDelay?: number
  className?: string
}

/**
 * AI 성공 컴포넌트
 */
export function AISuccess({ 
  type, 
  onDismiss, 
  autoHide = true, 
  autoHideDelay = 3000,
  className = ''
}: AISuccessProps) {
  const getTypeLabel = () => {
    return type === 'summary' ? '요약' : '태그'
  }

  // 자동 숨김 처리
  useEffect(() => {
    if (autoHide && onDismiss) {
      const timer = setTimeout(() => {
        onDismiss()
      }, autoHideDelay)

      return () => clearTimeout(timer)
    }
  }, [autoHide, autoHideDelay, onDismiss])

  return (
    <div 
      className={`flex items-center space-x-3 p-4 bg-green-50 dark:bg-green-950/20 rounded-lg border border-green-200 dark:border-green-800 ${className}`}
      role="status"
      aria-live="polite"
      aria-label={`AI ${getTypeLabel()} 생성 완료`}
    >
      {/* 성공 아이콘 */}
      <div className="flex-shrink-0">
        <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
      </div>

      {/* 메인 콘텐츠 */}
      <div className="flex-1">
        <p className="text-sm font-medium text-green-900 dark:text-green-100">
          AI {getTypeLabel()} 생성 완료!
        </p>
        <p className="text-xs text-green-700 dark:text-green-300 mt-1">
          {autoHide ? `${autoHideDelay / 1000}초 후 자동으로 사라집니다.` : ''}
        </p>
      </div>

      {/* 닫기 버튼 */}
      {onDismiss && (
        <button
          onClick={onDismiss}
          className="flex-shrink-0 text-green-600 dark:text-green-400 hover:text-green-800 dark:hover:text-green-200 transition-colors"
          aria-label="성공 메시지 닫기"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  )
}
