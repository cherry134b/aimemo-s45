// test-gemini-generation.ts
// Gemini API 텍스트 생성 테스트
import { config } from 'dotenv'

// .env.local 파일을 명시적으로 로드
config({ path: '.env.local' })

async function testGeminiGeneration() {
  try {
    console.log('🔑 API 키 확인:', process.env.GEMINI_API_KEY ? '설정됨' : '설정되지 않음')
    
    if (!process.env.GEMINI_API_KEY) {
      console.error('❌ GEMINI_API_KEY가 설정되지 않았습니다.')
      return
    }

    // 동적 import 사용
    const { GeminiClient } = await import('./lib/ai/gemini-client')
    
    console.log('📡 Gemini 클라이언트 생성 중...')
    const client = new GeminiClient()
    
    console.log('🏥 헬스체크 실행 중...')
    const isHealthy = await client.healthCheck()
    
    if (!isHealthy) {
      console.log('❌ 헬스체크 실패')
      return
    }
    
    console.log('✅ 헬스체크 성공!')
    
    // 다양한 텍스트 생성 테스트
    const testPrompts = [
      '안녕하세요! 간단한 인사말을 해주세요.',
      'AI의 장점에 대해 3가지 설명해주세요.',
      '프로그래밍 학습 방법을 요약해주세요.'
    ]
    
    for (let i = 0; i < testPrompts.length; i++) {
      const prompt = testPrompts[i]
      console.log(`\n🧪 테스트 ${i + 1}: "${prompt}"`)
      
      try {
        const startTime = Date.now()
        const result = await client.generateText(prompt)
        const duration = Date.now() - startTime
        
        console.log(`✅ 성공 (${duration}ms)`)
        console.log(`📝 결과: ${result.substring(0, 200)}${result.length > 200 ? '...' : ''}`)
        console.log(`📊 길이: ${result.length}자`)
        
      } catch (error) {
        console.error(`❌ 실패:`, error instanceof Error ? error.message : '알 수 없는 오류')
      }
    }
    
    console.log('\n🎉 모든 테스트 완료!')
    
  } catch (error) {
    console.error('💥 테스트 실패:', error instanceof Error ? error.message : '알 수 없는 오류')
    console.error('상세 오류:', error)
  }
}

testGeminiGeneration()
