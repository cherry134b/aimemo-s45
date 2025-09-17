// components/notes/tag-cloud.tsx
// 태그 클라우드 표시 컴포넌트
// 인기 태그를 시각적으로 표시하고 태그 기반 필터링을 제공하기 위해 존재
// 태그 사용 빈도에 따른 크기 조절과 클릭 이벤트를 포함하여 직관적인 태그 탐색 인터페이스를 제공

'use client'

import { Button } from '@/components/ui/button'
import { Tag } from 'lucide-react'

interface TagCloudProps {
  tags: { name: string; count: number }[]
  onTagClick: (tagName: string) => void
  maxDisplay?: number
  showCount?: boolean
  className?: string
}

export function TagCloud({ 
  tags, 
  onTagClick, 
  maxDisplay = 20, 
  showCount = true,
  className = ''
}: TagCloudProps) {
  if (tags.length === 0) {
    return (
      <div className={`text-center py-8 text-muted-foreground ${className}`}>
        <Tag className="h-8 w-8 mx-auto mb-2 opacity-50" />
        <p>태그가 없습니다.</p>
      </div>
    )
  }

  // 태그 정렬 및 제한
  const sortedTags = tags
    .sort((a, b) => b.count - a.count)
    .slice(0, maxDisplay)

  // 최대/최소 카운트 계산 (크기 조절용)
  const maxCount = Math.max(...sortedTags.map(tag => tag.count))
  const minCount = Math.min(...sortedTags.map(tag => tag.count))
  const countRange = maxCount - minCount

  // 태그 크기 계산 함수
  const getTagSize = (count: number) => {
    if (countRange === 0) return 'text-sm'
    
    const ratio = (count - minCount) / countRange
    if (ratio >= 0.8) return 'text-lg'
    if (ratio >= 0.6) return 'text-base'
    if (ratio >= 0.4) return 'text-sm'
    return 'text-xs'
  }

  // 태그 색상 계산 함수
  const getTagColor = (count: number) => {
    if (countRange === 0) return 'bg-secondary text-secondary-foreground'
    
    const ratio = (count - minCount) / countRange
    if (ratio >= 0.8) return 'bg-primary text-primary-foreground'
    if (ratio >= 0.6) return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
    if (ratio >= 0.4) return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
    return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200'
  }

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex items-center gap-2">
        <Tag className="h-4 w-4" />
        <h3 className="text-sm font-medium">인기 태그</h3>
      </div>
      
      <div className="flex flex-wrap gap-2">
        {sortedTags.map((tag, index) => (
          <Button
            key={index}
            variant="ghost"
            size="sm"
            onClick={() => onTagClick(tag.name)}
            className={`${getTagSize(tag.count)} ${getTagColor(tag.count)} hover:opacity-80 transition-opacity cursor-pointer`}
          >
            {tag.name}
            {showCount && (
              <span className="ml-1 text-xs opacity-70">
                ({tag.count})
              </span>
            )}
          </Button>
        ))}
      </div>

      {tags.length > maxDisplay && (
        <p className="text-xs text-muted-foreground text-center">
          상위 {maxDisplay}개 태그 표시 (총 {tags.length}개)
        </p>
      )}
    </div>
  )
}
