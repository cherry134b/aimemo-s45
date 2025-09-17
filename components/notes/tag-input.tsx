// components/notes/tag-input.tsx
// 태그 입력 및 자동완성 컴포넌트
// 사용자가 태그를 쉽게 입력하고 기존 태그를 재사용할 수 있도록 자동완성 기능을 제공하기 위해 존재
// 태그 검증, 중복 방지, 사용자 경험 최적화를 포함하여 효율적인 태그 관리 인터페이스를 제공

'use client'

import { useState, useEffect, useRef } from 'react'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { X, Plus } from 'lucide-react'
import { getPopularTags } from '@/lib/ai/actions'

interface TagInputProps {
  value: string[]
  onChange: (tags: string[]) => void
  placeholder?: string
  maxTags?: number
  disabled?: boolean
}

export function TagInput({
  value,
  onChange,
  placeholder = "태그를 입력하세요",
  maxTags = 6,
  disabled = false
}: TagInputProps) {
  const [inputValue, setInputValue] = useState('')
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [availableSuggestions, setAvailableSuggestions] = useState<string[]>([])
  const inputRef = useRef<HTMLInputElement>(null)
  const suggestionRef = useRef<HTMLDivElement>(null)

  // 인기 태그 로드
  useEffect(() => {
    const loadSuggestions = async () => {
      try {
        const result = await getPopularTags(20)
        if (result.success && result.tags) {
          setAvailableSuggestions(result.tags.map(tag => tag.name))
        }
      } catch (error) {
        console.error('Failed to load tag suggestions:', error)
      }
    }

    loadSuggestions()
  }, [])

  // 입력값 변경 시 제안 필터링
  useEffect(() => {
    if (inputValue.trim()) {
      const filtered = availableSuggestions
        .filter(suggestion => 
          suggestion.toLowerCase().includes(inputValue.toLowerCase()) &&
          !value.includes(suggestion)
        )
        .slice(0, 5)
      
      setShowSuggestions(filtered.length > 0)
    } else {
      setShowSuggestions(false)
    }
  }, [inputValue, availableSuggestions, value])

  // 외부 클릭 시 제안 숨기기
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        suggestionRef.current &&
        !suggestionRef.current.contains(event.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      addTag(inputValue.trim())
    } else if (e.key === 'Backspace' && inputValue === '' && value.length > 0) {
      // 빈 입력 상태에서 백스페이스 시 마지막 태그 삭제
      removeTag(value[value.length - 1])
    } else if (e.key === 'Escape') {
      setShowSuggestions(false)
      setInputValue('')
    }
  }

  const addTag = (tagName: string) => {
    if (!tagName || value.includes(tagName) || value.length >= maxTags) {
      return
    }

    // 태그 정규화
    const normalizedTag = tagName
      .trim()
      .toLowerCase()
      .replace(/[^\w\s가-힣-]/g, '')
      .replace(/\s+/g, ' ')

    if (normalizedTag.length === 0 || normalizedTag.length > 50) {
      return
    }

    onChange([...value, normalizedTag])
    setInputValue('')
    setShowSuggestions(false)
  }

  const removeTag = (tagName: string) => {
    onChange(value.filter(tag => tag !== tagName))
  }

  const handleSuggestionClick = (suggestion: string) => {
    addTag(suggestion)
  }

  const filteredSuggestions = availableSuggestions
    .filter(suggestion => 
      suggestion.toLowerCase().includes(inputValue.toLowerCase()) &&
      !value.includes(suggestion)
    )
    .slice(0, 5)

  return (
    <div className="relative">
      <div className="min-h-[40px] border border-input rounded-md p-2 flex flex-wrap gap-1 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
        {/* 기존 태그 표시 */}
        {value.map((tag, index) => (
          <Badge 
            key={index} 
            variant="secondary" 
            className="text-xs flex items-center gap-1"
          >
            {tag}
            {!disabled && (
              <button
                onClick={() => removeTag(tag)}
                className="ml-1 hover:text-red-600 transition-colors"
                aria-label={`${tag} 태그 삭제`}
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </Badge>
        ))}

        {/* 입력 필드 */}
        {value.length < maxTags && (
          <Input
            ref={inputRef}
            value={inputValue}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onFocus={() => {
              if (inputValue.trim()) {
                setShowSuggestions(filteredSuggestions.length > 0)
              }
            }}
            placeholder={value.length === 0 ? placeholder : ''}
            className="border-0 shadow-none focus-visible:ring-0 flex-1 min-w-[120px]"
            disabled={disabled}
          />
        )}
      </div>

      {/* 자동완성 제안 */}
      {showSuggestions && filteredSuggestions.length > 0 && (
        <div 
          ref={suggestionRef}
          className="absolute top-full left-0 right-0 z-50 mt-1 bg-popover border border-border rounded-md shadow-lg max-h-48 overflow-y-auto"
        >
          {filteredSuggestions.map((suggestion, index) => (
            <button
              key={index}
              onClick={() => handleSuggestionClick(suggestion)}
              className="w-full px-3 py-2 text-left text-sm hover:bg-accent hover:text-accent-foreground flex items-center gap-2"
            >
              <Plus className="h-3 w-3" />
              {suggestion}
            </button>
          ))}
        </div>
      )}

      {/* 도움말 텍스트 */}
      <div className="mt-1 text-xs text-muted-foreground">
        {value.length >= maxTags ? (
          <span className="text-orange-600">최대 {maxTags}개까지 추가 가능</span>
        ) : (
          <span>Enter 또는 쉼표로 태그 추가, 백스페이스로 삭제</span>
        )}
      </div>
    </div>
  )
}
