// lib/ai/monitoring.ts
// AI 처리 상태 모니터링 및 로깅 시스템
// AI 처리 과정의 상태 전환을 추적하고 사용자 경험 메트릭을 수집
// 디버깅, 성능 분석, 사용자 경험 개선을 위해 존재

import { AIProcessingStatus } from './types'

/**
 * 모니터링 이벤트 타입
 */
export interface MonitoringEvent {
  type: 'summary' | 'tags'
  from: AIProcessingStatus
  to: AIProcessingStatus
  timestamp: Date
  metadata?: {
    processingTime?: number
    errorType?: string
    retryCount?: number
    progress?: number
    userId?: string
    noteId?: string
  }
}

/**
 * 사용자 경험 메트릭 타입
 */
export interface UXMetrics {
  averageProcessingTime: number
  successRate: number
  errorRate: number
  timeoutRate: number
  retryRate: number
  totalRequests: number
}

/**
 * 로컬 스토리지에서 메트릭 관리
 */
class MetricsManager {
  private static readonly STORAGE_KEY = 'ai-processing-metrics'
  private static readonly MAX_EVENTS = 1000 // 최대 저장 이벤트 수

  /**
   * 이벤트 저장
   */
  static saveEvent(event: MonitoringEvent): void {
    if (typeof window === 'undefined') return

    try {
      const events = this.getEvents()
      events.push(event)

      // 최대 이벤트 수 제한
      if (events.length > this.MAX_EVENTS) {
        events.splice(0, events.length - this.MAX_EVENTS)
      }

      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(events))
    } catch (error) {
      console.warn('Failed to save monitoring event:', error)
    }
  }

  /**
   * 이벤트 조회
   */
  static getEvents(): MonitoringEvent[] {
    if (typeof window === 'undefined') return []

    try {
      const stored = localStorage.getItem(this.STORAGE_KEY)
      if (!stored) return []

      const events = JSON.parse(stored)
      return events.map((event: MonitoringEvent) => ({
        ...event,
        timestamp: new Date(event.timestamp)
      }))
    } catch (error) {
      console.warn('Failed to get monitoring events:', error)
      return []
    }
  }

  /**
   * 메트릭 계산
   */
  static calculateMetrics(type?: 'summary' | 'tags'): UXMetrics {
    const events = this.getEvents()
    const filteredEvents = type ? events.filter(e => e.type === type) : events

    if (filteredEvents.length === 0) {
      return {
        averageProcessingTime: 0,
        successRate: 0,
        errorRate: 0,
        timeoutRate: 0,
        retryRate: 0,
        totalRequests: 0
      }
    }

    const processingTimes = filteredEvents
      .filter(e => e.metadata?.processingTime)
      .map(e => e.metadata!.processingTime!)

    const successCount = filteredEvents.filter(e => e.to === AIProcessingStatus.SUCCESS).length
    const errorCount = filteredEvents.filter(e => e.to === AIProcessingStatus.ERROR).length
    const timeoutCount = filteredEvents.filter(e => e.to === AIProcessingStatus.TIMEOUT).length
    const retryCount = filteredEvents.filter(e => e.from === AIProcessingStatus.ERROR && e.to === AIProcessingStatus.RETRYING).length

    return {
      averageProcessingTime: processingTimes.length > 0 
        ? processingTimes.reduce((a, b) => a + b, 0) / processingTimes.length 
        : 0,
      successRate: (successCount / filteredEvents.length) * 100,
      errorRate: (errorCount / filteredEvents.length) * 100,
      timeoutRate: (timeoutCount / filteredEvents.length) * 100,
      retryRate: (retryCount / filteredEvents.length) * 100,
      totalRequests: filteredEvents.length
    }
  }

  /**
   * 메트릭 초기화
   */
  static clearMetrics(): void {
    if (typeof window === 'undefined') return
    localStorage.removeItem(this.STORAGE_KEY)
  }
}

/**
 * AI 처리 상태 로깅
 */
export function logAIProcessingState(
  type: 'summary' | 'tags',
  from: AIProcessingStatus,
  to: AIProcessingStatus,
  metadata?: MonitoringEvent['metadata']
): void {
  const event: MonitoringEvent = {
    type,
    from,
    to,
    timestamp: new Date(),
    metadata
  }

  // 콘솔 로깅 (개발 환경)
  if (process.env.NODE_ENV === 'development') {
    console.log(`[AI Processing] ${type}: ${from} -> ${to}`, metadata)
  }

  // 메트릭 저장
  MetricsManager.saveEvent(event)

  // 프로덕션에서는 실제 모니터링 시스템으로 전송
  if (process.env.NODE_ENV === 'production') {
    // TODO: 실제 모니터링 시스템 연동 (예: Sentry, DataDog 등)
    // sendToMonitoringSystem(event)
  }
}

/**
 * 처리 시간 측정 시작
 */
export function startProcessingTimer(): () => number {
  const startTime = Date.now()
  
  return () => {
    return Date.now() - startTime
  }
}

/**
 * 에러 발생 빈도 모니터링
 */
export function trackErrorFrequency(errorType: string): void {
  const errorKey = `ai-error-${errorType}`
  const count = parseInt(localStorage.getItem(errorKey) || '0', 10)
  localStorage.setItem(errorKey, (count + 1).toString())

  // 에러 빈도가 높으면 경고
  if (count > 10) {
    console.warn(`High error frequency detected for ${errorType}: ${count + 1} occurrences`)
  }
}

/**
 * 사용자 경험 메트릭 조회
 */
export function getUXMetrics(type?: 'summary' | 'tags'): UXMetrics {
  return MetricsManager.calculateMetrics(type)
}

/**
 * 메트릭 초기화
 */
export function clearMetrics(): void {
  MetricsManager.clearMetrics()
}

/**
 * 메트릭 내보내기 (디버깅용)
 */
export function exportMetrics(): string {
  const events = MetricsManager.getEvents()
  const metrics = MetricsManager.calculateMetrics()
  
  return JSON.stringify({
    events,
    metrics,
    exportedAt: new Date().toISOString()
  }, null, 2)
}
