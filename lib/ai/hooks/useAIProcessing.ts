// lib/ai/hooks/useAIProcessing.ts
// AI 처리 상태 관리 커스텀 훅
// AI 요약/태그 생성 과정의 상태를 관리하고 상태 지속성을 제공
// 사용자 경험 개선을 위한 실시간 상태 업데이트와 에러 복구 기능을 위해 존재

import { useState, useCallback, useEffect, useRef } from 'react'
import { AIProcessingStatus, AIProcessingState } from '../types'
import { isRetryableError } from '../errors'

/**
 * AI 처리 타입
 */
export type AIProcessingType = 'summary' | 'tags'

/**
 * 예상 소요 시간 계산 함수
 */
function getEstimatedDuration(type: AIProcessingType): number {
  switch (type) {
    case 'summary':
      return 5000 // 5초
    case 'tags':
      return 3000 // 3초
    default:
      return 4000 // 4초
  }
}

/**
 * AI 처리 상태 관리 훅
 */
export function useAIProcessing(type: AIProcessingType) {
  const [state, setState] = useState<AIProcessingState>({
    status: AIProcessingStatus.IDLE,
    timeoutMs: 30000, // 30초 기본값
    persisted: true
  })

  const timeoutRef = useRef<NodeJS.Timeout | null>(null)
  const retryTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  /**
   * 상태 지속성 저장
   */
  const persistState = useCallback(() => {
    if (state.persisted && typeof window !== 'undefined') {
      try {
        localStorage.setItem(`ai-processing-${type}`, JSON.stringify({
          ...state,
          startTime: state.startTime?.toISOString()
        }))
      } catch (error) {
        console.warn('Failed to persist AI processing state:', error)
      }
    }
  }, [state, type])

  /**
   * 상태 지속성 복원
   */
  const restoreState = useCallback(() => {
    if (typeof window === 'undefined') return

    try {
      const saved = localStorage.getItem(`ai-processing-${type}`)
      if (saved) {
        const parsed = JSON.parse(saved)
        const restoredState = {
          ...parsed,
          startTime: parsed.startTime ? new Date(parsed.startTime) : undefined
        }

        if (restoredState.status === AIProcessingStatus.LOADING) {
          // 로딩 상태가 저장되어 있으면 에러로 변경
          setState({
            ...restoredState,
            status: AIProcessingStatus.ERROR,
            error: {
              type: 'SESSION_RESTORED',
              message: '이전 세션에서 처리 중이던 작업이 중단되었습니다.',
              retryable: true,
              retryCount: 0,
              maxRetries: 3
            }
          })
        } else {
          setState(restoredState)
        }
      }
    } catch (error) {
      console.warn('Failed to restore AI processing state:', error)
    }
  }, [type])

  /**
   * 상태 지속성 정리
   */
  const clearPersistedState = useCallback(() => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(`ai-processing-${type}`)
    }
  }, [type])

  /**
   * 타임아웃 처리
   */
  const handleTimeout = useCallback(() => {
    setState(prev => ({
      ...prev,
      status: AIProcessingStatus.TIMEOUT,
      error: {
        type: 'TIMEOUT',
        message: 'AI 처리 시간이 초과되었습니다.',
        retryable: true,
        retryCount: prev.error?.retryCount || 0,
        maxRetries: 3
      }
    }))
  }, [])

  /**
   * 처리 시작
   */
  const startProcessing = useCallback(() => {
    setState({
      status: AIProcessingStatus.LOADING,
      startTime: new Date(),
      estimatedDuration: getEstimatedDuration(type),
      timeoutMs: 30000,
      persisted: true,
      progress: 0,
      error: undefined
    })

    // 타임아웃 설정
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }
    timeoutRef.current = setTimeout(() => {
      handleTimeout()
    }, 30000)
  }, [type, handleTimeout])

  /**
   * 진행률 업데이트
   */
  const updateProgress = useCallback((progress: number) => {
    setState(prev => ({ ...prev, progress: Math.min(100, Math.max(0, progress)) }))
  }, [])

  /**
   * 처리 완료
   */
  const completeProcessing = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
      timeoutRef.current = null
    }

    setState(prev => ({
      ...prev,
      status: AIProcessingStatus.SUCCESS,
      progress: 100,
      error: undefined
    }))

    // 성공 후 자동으로 상태 정리
    setTimeout(() => {
      setState({ status: AIProcessingStatus.IDLE, persisted: true })
      clearPersistedState()
    }, 3000)
  }, [clearPersistedState])

  /**
   * 에러 처리
   */
  const handleError = useCallback((error: Error, retryCount = 0) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
      timeoutRef.current = null
    }

    const isRetryable = isRetryableError(error)
    setState(prev => ({
      ...prev,
      status: AIProcessingStatus.ERROR,
      error: {
        type: error.name || 'UNKNOWN',
        message: error.message,
        retryable: isRetryable,
        retryCount,
        maxRetries: isRetryable ? 3 : 0
      }
    }))
  }, [])

  /**
   * 재시도
   */
  const retry = useCallback(() => {
    const currentRetryCount = state.error?.retryCount || 0
    const maxRetries = state.error?.maxRetries || 3

    if (currentRetryCount >= maxRetries) {
      setState(prev => ({
        ...prev,
        error: {
          ...prev.error!,
          retryable: false
        }
      }))
      return
    }

    setState(prev => ({
      ...prev,
      status: AIProcessingStatus.RETRYING,
      error: {
        ...prev.error!,
        retryCount: currentRetryCount + 1
      }
    }))

    // 재시도 전 잠시 대기
    retryTimeoutRef.current = setTimeout(() => {
      startProcessing()
    }, 1000)
  }, [state.error, startProcessing])

  /**
   * 상태 초기화
   */
  const reset = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
      timeoutRef.current = null
    }
    if (retryTimeoutRef.current) {
      clearTimeout(retryTimeoutRef.current)
      retryTimeoutRef.current = null
    }

    setState({ status: AIProcessingStatus.IDLE, persisted: true })
    clearPersistedState()
  }, [clearPersistedState])

  /**
   * 상태 지속성 자동 저장
   */
  useEffect(() => {
    persistState()
  }, [persistState])

  /**
   * 컴포넌트 마운트 시 상태 복원
   */
  useEffect(() => {
    restoreState()
  }, [restoreState])

  /**
   * 컴포넌트 언마운트 시 정리
   */
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current)
      }
    }
  }, [])

  return {
    state,
    startProcessing,
    updateProgress,
    completeProcessing,
    handleError,
    handleTimeout,
    retry,
    reset,
    persistState,
    restoreState,
    clearPersistedState
  }
}
