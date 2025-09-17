// app/test-ai/page.tsx
// AI 텍스트 생성 테스트 페이지
// Gemini API 기능을 웹에서 직접 테스트할 수 있는 페이지
// 개발 중 AI 기능 검증을 위해 존재

'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Loader2, Sparkles, Copy, Check } from 'lucide-react'
import { generateAIText } from '@/lib/ai/actions'

export default function TestAIPage() {
  const [prompt, setPrompt] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [result, setResult] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError('프롬프트를 입력해주세요.')
      return
    }

    setIsGenerating(true)
    setError(null)
    setResult('')

    try {
      const result = await generateAIText(prompt.trim(), 'test-user')
      
      if (result.success && result.text) {
        setResult(result.text)
      } else {
        setError(result.error || '텍스트 생성에 실패했습니다.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI 텍스트 생성 중 오류가 발생했습니다.')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(result)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('복사 실패:', err)
    }
  }

  const presetPrompts = [
    '안녕하세요! 간단한 인사말을 해주세요.',
    'AI의 장점에 대해 3가지 설명해주세요.',
    '프로그래밍 학습 방법을 요약해주세요.',
    '오늘 날씨에 대한 시를 써주세요.',
    '간단한 요리 레시피를 알려주세요.'
  ]

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-purple-600" />
              AI 텍스트 생성 테스트
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* 프롬프트 입력 */}
            <div className="space-y-2">
              <label className="text-sm font-medium">프롬프트</label>
              <Textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="AI에게 어떤 텍스트를 생성해달라고 요청할지 입력하세요..."
                className="min-h-[120px]"
              />
            </div>

            {/* 프리셋 프롬프트 */}
            <div className="space-y-2">
              <label className="text-sm text-gray-600">빠른 프롬프트</label>
              <div className="flex flex-wrap gap-2">
                {presetPrompts.map((preset, index) => (
                  <Button
                    key={index}
                    variant="outline"
                    size="sm"
                    onClick={() => setPrompt(preset)}
                    className="text-xs"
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
              className="w-full"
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
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}

            {/* 결과 */}
            {result && (
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">생성된 텍스트</CardTitle>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleCopy}
                    >
                      {copied ? (
                        <>
                          <Check className="w-4 h-4 mr-2" />
                          복사됨
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4 mr-2" />
                          복사
                        </>
                      )}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="prose prose-sm max-w-none">
                    <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">
                      {result}
                    </pre>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 사용법 안내 */}
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h3 className="font-medium text-blue-900 mb-2">사용법</h3>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• 프롬프트를 입력하거나 빠른 프롬프트를 선택하세요</li>
                <li>• &quot;텍스트 생성하기&quot; 버튼을 클릭하세요</li>
                <li>• 생성된 텍스트를 확인하고 복사할 수 있습니다</li>
                <li>• 실제 노트에서는 &quot;사용하기&quot; 버튼으로 내용에 적용됩니다</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
