// components/ui/ai-error.tsx
// AI 처리 에러 상태 표시 컴포넌트
// AI 요약/태그 생성 실패 시 에러 메시지와 재시도 옵션을 제공
// 사용자가 에러 상황을 이해하고 적절한 조치를 취할 수 있도록 하기 위해 존재

import React from 'react'
import { AlertCircle, RefreshCw, X } from 'lucide-react'
import { Button } from './button'

/**
 * AI 에러 컴포넌트 Props
 */
interface AIErrorProps {
  error: {
    type: string
    message: string
    retryable: boolean
    retryCount?: number
    maxRetries?: number
  }
  onRetry?: () => void
  onDismiss?: () => void
  className?: string
}

/**
 * 에러 타입별 메시지 생성
 */
function getErrorMessage(type: string): string {
  switch (type) {
    case 'TIMEOUT':
      return 'AI 처리 시간이 초과되었습니다. 자동으로 다시 시도합니다.'
    case 'QUOTA_EXCEEDED':
      return 'AI API 사용량이 초과되었습니다. 잠시 후 다시 시도해주세요.'
    case 'NETWORK_ERROR':
      return '네트워크 연결을 확인해주세요. 연결 후 다시 시도합니다.'
    case 'API_ERROR':
      return 'AI 서비스에 일시적인 문제가 발생했습니다. 다시 시도해주세요.'
    case 'SESSION_RESTORED':
      return '이전 세션에서 처리 중이던 작업이 중단되었습니다. 다시 시도해주세요.'
    case 'API_KEY_INVALID':
      return 'API 키가 유효하지 않습니다. 관리자에게 문의해주세요.'
    case 'RATE_LIMIT_EXCEEDED':
      return '요청 빈도가 너무 높습니다. 잠시 후 다시 시도해주세요.'
    case 'CONTENT_FILTERED':
      return '콘텐츠가 정책에 위반되어 처리할 수 없습니다.'
    case 'INVALID_REQUEST':
      return '잘못된 요청입니다. 페이지를 새로고침해주세요.'
    default:
      return '알 수 없는 오류가 발생했습니다. 다시 시도해주세요.'
  }
}

/**
 * 재시도 버튼 텍스트 생성
 */
function getRetryButtonText(error: AIErrorProps['error']): string {
  const retryCount = error.retryCount || 0
  const maxRetries = error.maxRetries || 3

  if (retryCount >= maxRetries) {
    return '재시도 한도 초과'
  }

  return `다시 시도 (${retryCount}/${maxRetries})`
}

/**
 * AI 에러 컴포넌트
 */
export function AIError({ error, onRetry, onDismiss, className = '' }: AIErrorProps) {
  const isRetryDisabled = error.retryCount !== undefined && 
                         error.maxRetries !== undefined && 
                         error.retryCount >= error.maxRetries

  const handleRetry = () => {
    if (!isRetryDisabled && onRetry) {
      onRetry()
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      handleRetry()
    }
  }

  return (
    <div 
      className={`flex items-start space-x-3 p-4 bg-red-50 dark:bg-red-950/20 rounded-lg border border-red-200 dark:border-red-800 ${className}`}
      role="alert"
      aria-live="assertive"
      aria-label="AI 처리 실패"
    >
      {/* 에러 아이콘 */}
      <div className="flex-shrink-0">
        <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
      </div>

      {/* 메인 콘텐츠 */}
      <div className="flex-1 min-w-0">
        <h3 className="text-sm font-medium text-red-900 dark:text-red-100">
          AI 처리 실패
        </h3>
        <p className="text-sm text-red-700 dark:text-red-300 mt-1">
          {getErrorMessage(error.type)}
        </p>

        {/* 원본 에러 메시지 (디버그용) */}
        {process.env.NODE_ENV === 'development' && error.message && (
          <p className="text-xs text-red-600 dark:text-red-400 mt-1 font-mono">
            {error.message}
          </p>
        )}

        {/* 액션 버튼들 */}
        {error.retryable && (
          <div className="mt-3 flex space-x-2">
            <Button 
              size="sm" 
              variant="outline" 
              onClick={handleRetry}
              onKeyDown={handleKeyDown}
              disabled={isRetryDisabled}
              className="text-red-700 dark:text-red-300 border-red-300 dark:border-red-700 hover:bg-red-100 dark:hover:bg-red-900/20"
              aria-label="AI 처리 다시 시도"
            >
              <RefreshCw className="h-3 w-3 mr-1" />
              {getRetryButtonText(error)}
            </Button>
            
            {onDismiss && (
              <Button 
                size="sm" 
                variant="ghost" 
                onClick={onDismiss}
                className="text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/20"
                aria-label="에러 메시지 닫기"
              >
                <X className="h-3 w-3 mr-1" />
                닫기
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
