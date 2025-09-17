// components/notes/ai-text-generator-inline.tsx
// 인라인 AI 텍스트 생성 컴포넌트
// 노트 작성 페이지에 직접 포함되는 AI 텍스트 생성 기능
// 팝업 없이 페이지 내에서 바로 사용할 수 있도록 구현

'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Loader2, Sparkles, Copy, Check } from 'lucide-react'
import { generateAIText } from '@/lib/ai/actions'

interface AITextGeneratorInlineProps {
  currentContent: string
  onContentGenerated: (newContent: string) => void
}

export function AITextGeneratorInline({ currentContent, onContentGenerated }: AITextGeneratorInlineProps) {
  const [prompt, setPrompt] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatedText, setGeneratedText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError('프롬프트를 입력해주세요.')
      return
    }

    setIsGenerating(true)
    setError(null)
    setGeneratedText('')

    try {
      const result = await generateAIText(prompt.trim(), 'inline-generator')
      
      if (result.success && result.text) {
        setGeneratedText(result.text)
      } else {
        setError(result.error || '텍스트 생성에 실패했습니다.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI 텍스트 생성 중 오류가 발생했습니다.')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleUseText = () => {
    if (generatedText) {
      onContentGenerated(generatedText)
      setPrompt('')
      setGeneratedText('')
      setError(null)
    }
  }

  const handleAppendText = () => {
    if (generatedText) {
      const newContent = currentContent ? `${currentContent}\n\n${generatedText}` : generatedText
      onContentGenerated(newContent)
      setPrompt('')
      setGeneratedText('')
      setError(null)
    }
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generatedText)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('복사 실패:', err)
    }
  }

  const presetPrompts = [
    '이 내용을 더 자세히 설명해주세요',
    '이 주제에 대한 요약을 작성해주세요',
    '이 내용을 바탕으로 아이디어를 확장해주세요',
    '이 내용의 핵심 포인트를 정리해주세요',
    '이 주제에 대한 질문들을 생성해주세요'
  ]

  return (
    <div className="border border-purple-200 bg-purple-50/30 rounded-lg overflow-hidden">
      {/* 헤더 */}
      <div className="p-4 border-b border-purple-200 bg-white">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-purple-600" />
          <h3 className="text-lg font-semibold text-purple-800">AI 텍스트 생성</h3>
        </div>
      </div>

      {/* 내용 */}
      <div className="p-4 bg-white space-y-4">
        {/* 프롬프트 입력 */}
        <div className="space-y-2">
          <Label htmlFor="ai-prompt" className="text-sm font-medium text-purple-700">
            프롬프트
          </Label>
          <Textarea
            id="ai-prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="AI에게 어떤 텍스트를 생성해달라고 요청할지 입력하세요..."
            className="min-h-[80px] border-purple-200 focus:border-purple-400"
          />
        </div>

        {/* 프리셋 프롬프트 */}
        <div className="space-y-2">
          <Label className="text-sm text-purple-600">빠른 프롬프트</Label>
          <div className="flex flex-wrap gap-2">
            {presetPrompts.map((preset, index) => (
              <Button
                key={index}
                variant="outline"
                size="sm"
                onClick={() => setPrompt(preset)}
                className="text-xs border-purple-200 text-purple-700 hover:bg-purple-100"
              >
                {preset}
              </Button>
            ))}
          </div>
        </div>

        {/* 생성 버튼 */}
        <Button 
          onClick={handleGenerate} 
          disabled={isGenerating || !prompt.trim()}
          className="w-full bg-purple-600 hover:bg-purple-700 text-white"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              생성 중...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 mr-2" />
              텍스트 생성하기
            </>
          )}
        </Button>

        {/* 에러 메시지 */}
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-md">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        {/* 생성된 텍스트 */}
        {generatedText && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium text-purple-700">생성된 텍스트</Label>
              <Button
                variant="outline"
                size="sm"
                onClick={handleCopy}
                className="text-xs border-purple-200 text-purple-700 hover:bg-purple-100"
              >
                {copied ? (
                  <>
                    <Check className="w-3 h-3 mr-1" />
                    복사됨
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3 mr-1" />
                    📋 복사
                  </>
                )}
              </Button>
            </div>
            
            <div className="p-3 bg-gray-50 border border-purple-200 rounded-md">
              <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-gray-700">
                {generatedText}
              </pre>
            </div>

            <div className="space-y-2">
              <p className="text-sm text-gray-600 font-medium">메모장에 반영하기:</p>
              <div className="flex gap-2">
                <Button
                  onClick={handleUseText}
                  size="sm"
                  className="flex-1 bg-purple-600 hover:bg-purple-700 text-white font-medium"
                >
                  ✏️ 내용 교체하기
                </Button>
                <Button
                  onClick={handleAppendText}
                  variant="outline"
                  size="sm"
                  className="flex-1 border-purple-200 text-purple-700 hover:bg-purple-100 font-medium"
                >
                  ➕ 내용 추가하기
                </Button>
              </div>
              <p className="text-xs text-gray-500">
                • 교체: 기존 내용을 생성된 텍스트로 완전히 바꿉니다<br/>
                • 추가: 기존 내용 뒤에 생성된 텍스트를 추가합니다
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}