// lib/utils/date.ts
// 날짜 포맷팅 유틸리티 함수
// 일관된 날짜 표시를 위해 사용
// 다양한 날짜 형식을 안전하게 처리하기 위해 존재

/**
 * 날짜를 한국어 형식으로 포맷팅하는 함수
 */
export function formatDate(date: string | Date | null | undefined): string {
  if (!date) {
    return '날짜 정보 없음'
  }

  try {
    const dateObj = new Date(date)
    
    // 유효하지 않은 날짜인지 확인
    if (isNaN(dateObj.getTime())) {
      return '날짜 정보 없음'
    }

    return dateObj.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  } catch {
    return '날짜 정보 없음'
  }
}

/**
 * 상대적 시간을 표시하는 함수 (예: "2시간 전", "3일 전")
 */
export function formatRelativeTime(date: string | Date | null | undefined): string {
  if (!date) {
    return '날짜 정보 없음'
  }

  try {
    const dateObj = new Date(date)
    
    if (isNaN(dateObj.getTime())) {
      return '날짜 정보 없음'
    }

    const now = new Date()
    const diffInSeconds = Math.floor((now.getTime() - dateObj.getTime()) / 1000)

    if (diffInSeconds < 60) {
      return '방금 전'
    } else if (diffInSeconds < 3600) {
      const minutes = Math.floor(diffInSeconds / 60)
      return `${minutes}분 전`
    } else if (diffInSeconds < 86400) {
      const hours = Math.floor(diffInSeconds / 3600)
      return `${hours}시간 전`
    } else if (diffInSeconds < 2592000) {
      const days = Math.floor(diffInSeconds / 86400)
      return `${days}일 전`
    } else {
      return formatDate(date)
    }
  } catch {
    return '날짜 정보 없음'
  }
}
