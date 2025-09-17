// components/notes/ai-processing-status.tsx
// AI 처리 상태 통합 표시 컴포넌트
// 요약/태그 생성 상태를 통합하여 표시하고 접근성을 고려한 디자인을 제공
// 사용자가 AI 처리 상태를 한눈에 파악할 수 있도록 하기 위해 존재

import React from 'react'
import { AIProcessingState, AIProcessingStatus } from '@/lib/ai/types'
import { AILoading } from '@/components/ui/ai-loading'
import { AIError } from '@/components/ui/ai-error'
import { AISuccess } from '@/components/ui/ai-success'

/**
 * AI 처리 상태 통합 컴포넌트 Props
 */
interface AIProcessingStatusDisplayProps {
  summaryState: AIProcessingState
  tagsState: AIProcessingState
  onRetrySummary?: () => void
  onRetryTags?: () => void
  onDismissSummary?: () => void
  onDismissTags?: () => void
  className?: string
}

/**
 * AI 처리 상태 통합 컴포넌트
 */
export function AIProcessingStatusDisplay({
  summaryState,
  tagsState,
  onRetrySummary,
  onRetryTags,
  onDismissSummary,
  onDismissTags,
  className = ''
}: AIProcessingStatusDisplayProps) {
  // 상태가 IDLE이 아닌 경우만 렌더링
  const hasActiveStates = summaryState.status !== AIProcessingStatus.IDLE || 
                         tagsState.status !== AIProcessingStatus.IDLE

  if (!hasActiveStates) {
    return null
  }

  return (
    <div 
      className={`space-y-3 ${className}`}
      role="region"
      aria-label="AI 처리 상태"
    >
      {/* 요약 처리 상태 */}
      {summaryState.status !== AIProcessingStatus.IDLE && (
        <div role="group" aria-label="요약 생성 상태">
          {summaryState.status === AIProcessingStatus.LOADING && (
            <AILoading 
              type="summary"
              progress={summaryState.progress}
              estimatedDuration={summaryState.estimatedDuration}
              message={summaryState.message}
            />
          )}
          
          {summaryState.status === AIProcessingStatus.SUCCESS && (
            <AISuccess 
              type="summary"
              onDismiss={onDismissSummary}
            />
          )}
          
          {(summaryState.status === AIProcessingStatus.ERROR || 
            summaryState.status === AIProcessingStatus.TIMEOUT) && 
           summaryState.error && (
            <AIError 
              error={summaryState.error}
              onRetry={onRetrySummary}
              onDismiss={onDismissSummary}
            />
          )}

          {summaryState.status === AIProcessingStatus.RETRYING && (
            <AILoading 
              type="summary"
              progress={summaryState.progress}
              estimatedDuration={summaryState.estimatedDuration}
              message="다시 시도 중..."
            />
          )}
        </div>
      )}

      {/* 태그 처리 상태 */}
      {tagsState.status !== AIProcessingStatus.IDLE && (
        <div role="group" aria-label="태그 생성 상태">
          {tagsState.status === AIProcessingStatus.LOADING && (
            <AILoading 
              type="tags"
              progress={tagsState.progress}
              estimatedDuration={tagsState.estimatedDuration}
              message={tagsState.message}
            />
          )}
          
          {tagsState.status === AIProcessingStatus.SUCCESS && (
            <AISuccess 
              type="tags"
              onDismiss={onDismissTags}
            />
          )}
          
          {(tagsState.status === AIProcessingStatus.ERROR || 
            tagsState.status === AIProcessingStatus.TIMEOUT) && 
           tagsState.error && (
            <AIError 
              error={tagsState.error}
              onRetry={onRetryTags}
              onDismiss={onDismissTags}
            />
          )}

          {tagsState.status === AIProcessingStatus.RETRYING && (
            <AILoading 
              type="tags"
              progress={tagsState.progress}
              estimatedDuration={tagsState.estimatedDuration}
              message="다시 시도 중..."
            />
          )}
        </div>
      )}
    </div>
  )
}
