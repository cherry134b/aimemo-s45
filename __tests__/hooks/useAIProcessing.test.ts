// __tests__/hooks/useAIProcessing.test.ts
// AI 처리 상태 관리 훅 테스트
// 상태 전환, 에러 처리, 상태 지속성, 타임아웃 처리 검증
// 훅의 정확한 동작과 사용자 경험을 보장하기 위해 존재

import { renderHook, act } from '@testing-library/react'
import { useAIProcessing } from '@/lib/ai/hooks/useAIProcessing'
import { AIProcessingStatus } from '@/lib/ai/types'

// localStorage 모킹
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
}
Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
})

// 타이머 모킹
jest.useFakeTimers()

describe('useAIProcessing', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    jest.clearAllTimers()
    localStorageMock.getItem.mockReturnValue(null)
  })

  afterEach(() => {
    jest.runOnlyPendingTimers()
    jest.useRealTimers()
    jest.useFakeTimers()
  })

  it('초기 상태가 IDLE로 설정된다', () => {
    const { result } = renderHook(() => useAIProcessing('summary'))
    
    expect(result.current.state.status).toBe(AIProcessingStatus.IDLE)
    expect(result.current.state.persisted).toBe(true)
  })

  it('처리 시작 시 상태가 LOADING으로 변경된다', () => {
    const { result } = renderHook(() => useAIProcessing('summary'))
    
    act(() => {
      result.current.startProcessing()
    })
    
    expect(result.current.state.status).toBe(AIProcessingStatus.LOADING)
    expect(result.current.state.startTime).toBeInstanceOf(Date)
    expect(result.current.state.estimatedDuration).toBe(5000) // summary 타입
    expect(result.current.state.progress).toBe(0)
  })

  it('태그 타입의 예상 소요 시간이 올바르게 설정된다', () => {
    const { result } = renderHook(() => useAIProcessing('tags'))
    
    act(() => {
      result.current.startProcessing()
    })
    
    expect(result.current.state.estimatedDuration).toBe(3000) // tags 타입
  })

  it('진행률을 올바르게 업데이트한다', () => {
    const { result } = renderHook(() => useAIProcessing('summary'))
    
    act(() => {
      result.current.startProcessing()
    })
    
    act(() => {
      result.current.updateProgress(50)
    })
    
    expect(result.current.state.progress).toBe(50)
  })

  it('진행률이 범위를 벗어날 때 올바르게 제한한다', () => {
    const { result } = renderHook(() => useAIProcessing('summary'))
    
    act(() => {
      result.current.startProcessing()
    })
    
    act(() => {
      result.current.updateProgress(150)
    })
    expect(result.current.state.progress).toBe(100)
    
    act(() => {
      result.current.updateProgress(-10)
    })
    expect(result.current.state.progress).toBe(0)
  })

  it('처리 완료 시 상태가 SUCCESS로 변경된다', () => {
    const { result } = renderHook(() => useAIProcessing('summary'))
    
    act(() => {
      result.current.startProcessing()
    })
    
    act(() => {
      result.current.completeProcessing({ result: 'test' })
    })
    
    expect(result.current.state.status).toBe(AIProcessingStatus.SUCCESS)
    expect(result.current.state.progress).toBe(100)
    expect(result.current.state.error).toBeUndefined()
  })

  it('에러 처리 시 상태가 ERROR로 변경된다', () => {
    const { result } = renderHook(() => useAIProcessing('summary'))
    const error = new Error('Test error')
    
    act(() => {
      result.current.startProcessing()
    })
    
    act(() => {
      result.current.handleError(error, 1)
    })
    
    expect(result.current.state.status).toBe(AIProcessingStatus.ERROR)
    expect(result.current.state.error).toEqual({
      type: 'Error',
      message: 'Test error',
      retryable: true, // isRetryableError가 true를 반환한다고 가정
      retryCount: 1,
      maxRetries: 3
    })
  })

  it('타임아웃 처리 시 상태가 TIMEOUT으로 변경된다', () => {
    const { result } = renderHook(() => useAIProcessing('summary'))
    
    act(() => {
      result.current.startProcessing()
    })
    
    act(() => {
      result.current.handleTimeout()
    })
    
    expect(result.current.state.status).toBe(AIProcessingStatus.TIMEOUT)
    expect(result.current.state.error).toEqual({
      type: 'TIMEOUT',
      message: 'AI 처리 시간이 초과되었습니다.',
      retryable: true,
      retryCount: 0,
      maxRetries: 3
    })
  })

  it('재시도 기능이 올바르게 작동한다', () => {
    const { result } = renderHook(() => useAIProcessing('summary'))
    
    act(() => {
      result.current.startProcessing()
    })
    
    act(() => {
      result.current.handleError(new Error('Test error'), 0)
    })
    
    act(() => {
      result.current.retry()
    })
    
    expect(result.current.state.status).toBe(AIProcessingStatus.RETRYING)
    expect(result.current.state.error?.retryCount).toBe(1)
  })

  it('재시도 한도 초과 시 재시도가 비활성화된다', () => {
    const { result } = renderHook(() => useAIProcessing('summary'))
    
    act(() => {
      result.current.startProcessing()
    })
    
    act(() => {
      result.current.handleError(new Error('Test error'), 3)
    })
    
    act(() => {
      result.current.retry()
    })
    
    expect(result.current.state.error?.retryable).toBe(false)
  })

  it('상태 초기화가 올바르게 작동한다', () => {
    const { result } = renderHook(() => useAIProcessing('summary'))
    
    act(() => {
      result.current.startProcessing()
    })
    
    act(() => {
      result.current.reset()
    })
    
    expect(result.current.state.status).toBe(AIProcessingStatus.IDLE)
    expect(localStorageMock.removeItem).toHaveBeenCalledWith('ai-processing-summary')
  })

  it('상태 지속성이 올바르게 작동한다', () => {
    const { result } = renderHook(() => useAIProcessing('summary'))
    
    act(() => {
      result.current.startProcessing()
    })
    
    act(() => {
      result.current.persistState()
    })
    
    expect(localStorageMock.setItem).toHaveBeenCalledWith(
      'ai-processing-summary',
      expect.stringContaining('"status":"loading"')
    )
  })

  it('저장된 로딩 상태를 복원할 때 에러로 변경한다', () => {
    const savedState = {
      status: AIProcessingStatus.LOADING,
      startTime: new Date().toISOString(),
      progress: 50
    }
    
    localStorageMock.getItem.mockReturnValue(JSON.stringify(savedState))
    
    const { result } = renderHook(() => useAIProcessing('summary'))
    
    act(() => {
      result.current.restoreState()
    })
    
    expect(result.current.state.status).toBe(AIProcessingStatus.ERROR)
    expect(result.current.state.error?.type).toBe('SESSION_RESTORED')
  })

  it('저장된 완료 상태를 복원할 때 올바르게 복원한다', () => {
    const savedState = {
      status: AIProcessingStatus.SUCCESS,
      progress: 100
    }
    
    localStorageMock.getItem.mockReturnValue(JSON.stringify(savedState))
    
    const { result } = renderHook(() => useAIProcessing('summary'))
    
    act(() => {
      result.current.restoreState()
    })
    
    expect(result.current.state.status).toBe(AIProcessingStatus.SUCCESS)
    expect(result.current.state.progress).toBe(100)
  })

  it('타임아웃 타이머가 올바르게 설정된다', () => {
    const { result } = renderHook(() => useAIProcessing('summary'))
    
    act(() => {
      result.current.startProcessing()
    })
    
    // 30초 후 타임아웃이 발생해야 함
    act(() => {
      jest.advanceTimersByTime(30000)
    })
    
    expect(result.current.state.status).toBe(AIProcessingStatus.TIMEOUT)
  })

  it('처리 완료 시 타임아웃 타이머가 정리된다', () => {
    const { result } = renderHook(() => useAIProcessing('summary'))
    
    act(() => {
      result.current.startProcessing()
    })
    
    act(() => {
      result.current.completeProcessing()
    })
    
    // 타이머를 진행해도 타임아웃이 발생하지 않음
    act(() => {
      jest.advanceTimersByTime(30000)
    })
    
    expect(result.current.state.status).toBe(AIProcessingStatus.SUCCESS)
  })

  it('재시도 타이머가 올바르게 작동한다', () => {
    const { result } = renderHook(() => useAIProcessing('summary'))
    
    act(() => {
      result.current.startProcessing()
    })
    
    act(() => {
      result.current.handleError(new Error('Test error'), 0)
    })
    
    act(() => {
      result.current.retry()
    })
    
    // 1초 후 재시도가 시작되어야 함
    act(() => {
      jest.advanceTimersByTime(1000)
    })
    
    expect(result.current.state.status).toBe(AIProcessingStatus.LOADING)
  })
})
