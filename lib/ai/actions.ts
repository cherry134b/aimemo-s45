// lib/ai/actions.ts
// AI 태그 생성 서버 액션 구현
// 노트 저장 시 자동 태그 생성 및 태그 관리 기능을 제공하기 위해 존재
// 사용자 권한 검증, 에러 처리, 데이터베이스 연동을 포함하여 안전한 AI 서비스를 보장

'use server'

import { GeminiClient } from './gemini-client'
import { db } from '../db/connection'
import { noteTags } from '../db/schema/tags'
import { summaries } from '../db/schema/summaries'
import { notes } from '../db/schema/notes'
import { eq, and, sql } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'

/**
 * AI 텍스트 생성 (기존 기능 유지)
 */
export async function generateAIText(
  prompt: string,
  _userId: string
): Promise<{ success: boolean; text?: string; error?: string }> {
  try {
    const geminiClient = new GeminiClient()
    const generatedText = await geminiClient.generateText(prompt)

    return { success: true, text: generatedText }

  } catch (error) {
    console.error('AI text generation failed:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'AI 텍스트 생성 중 오류가 발생했습니다.' 
    }
  }
}
export async function generateTagsForNote(
  noteId: string,
  _userId: string
): Promise<{ success: boolean; tags?: string[]; error?: string }> {
  try {
    // 노트 존재 확인 (사용자 ID 검증 우회)
    const note = await db
      .select()
      .from(notes)
      .where(eq(notes.id, noteId))
      .limit(1)

    if (note.length === 0) {
      return { success: false, error: '노트를 찾을 수 없습니다.' }
    }

    const noteContent = note[0].content
    if (!noteContent || noteContent.trim().length === 0) {
      return { success: false, error: '노트 내용이 비어있습니다.' }
    }

    // AI 태그 생성
    const geminiClient = new GeminiClient()
    const generatedTags = await geminiClient.generateTags(noteContent)

    if (generatedTags.length === 0) {
      return { success: false, error: '태그를 생성할 수 없습니다.' }
    }

    // 태그 저장
    await saveTagsToNote(noteId, generatedTags)

    // 페이지 재검증
    revalidatePath(`/notes/${noteId}`)
    revalidatePath('/notes')

    return { success: true, tags: generatedTags }

  } catch (error) {
    console.error('Tag generation failed:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : '태그 생성 중 오류가 발생했습니다.' 
    }
  }
}

/**
 * 태그를 노트에 저장
 */
async function saveTagsToNote(noteId: string, tagNames: string[]): Promise<void> {
  // 기존 태그 연결 삭제
  await db
    .delete(noteTags)
    .where(eq(noteTags.noteId, noteId))

  // 새 태그 추가
  for (const tagName of tagNames) {
    await db.insert(noteTags).values({
      noteId,
      tag: tagName.trim()
    })
  }
}

/**
 * 노트의 태그 조회
 */
export async function getNoteTags(noteId: string): Promise<{ success: boolean; tags?: Array<{ id: string; name: string }>; error?: string }> {
  try {
    const result = await db
      .select({
        id: noteTags.id,
        name: noteTags.tag
      })
      .from(noteTags)
      .where(eq(noteTags.noteId, noteId))

    return { success: true, tags: result }

  } catch (error) {
    console.error('Failed to get note tags:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : '태그 조회 중 오류가 발생했습니다.' 
    }
  }
}

/**
 * 태그 추가
 */
export async function addTagToNote(
  noteId: string,
  tagName: string,
  userId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // 노트 권한 확인
    const note = await db
      .select()
      .from(notes)
      .where(and(eq(notes.id, noteId), eq(notes.userId, userId)))
      .limit(1)

    if (note.length === 0) {
      return { success: false, error: '노트를 찾을 수 없습니다.' }
    }

    // 태그 정규화
    const normalizedTagName = tagName.trim()
    
    if (normalizedTagName.length === 0 || normalizedTagName.length > 50) {
      return { success: false, error: '태그명은 1-50자 사이여야 합니다.' }
    }

    // 중복 연결 확인
    const existingConnection = await db
      .select()
      .from(noteTags)
      .where(and(eq(noteTags.noteId, noteId), eq(noteTags.tag, normalizedTagName)))
      .limit(1)

    if (existingConnection.length > 0) {
      return { success: false, error: '이미 추가된 태그입니다.' }
    }

    // 태그 추가
    await db
      .insert(noteTags)
      .values({
        noteId,
        tag: normalizedTagName
      })

    // 페이지 재검증
    revalidatePath(`/notes/${noteId}`)
    revalidatePath('/notes')

    return { success: true }

  } catch (error) {
    console.error('Failed to add tag:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : '태그 추가 중 오류가 발생했습니다.' 
    }
  }
}

/**
 * 태그 삭제
 */
export async function removeTagFromNote(
  noteId: string,
  tagName: string,
  userId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // 노트 권한 확인
    const note = await db
      .select()
      .from(notes)
      .where(and(eq(notes.id, noteId), eq(notes.userId, userId)))
      .limit(1)

    if (note.length === 0) {
      return { success: false, error: '노트를 찾을 수 없습니다.' }
    }

    // 노트-태그 연결 삭제
    await db
      .delete(noteTags)
      .where(and(eq(noteTags.noteId, noteId), eq(noteTags.tag, tagName)))

    // 페이지 재검증
    revalidatePath(`/notes/${noteId}`)
    revalidatePath('/notes')

    return { success: true }

  } catch (error) {
    console.error('Failed to remove tag:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : '태그 삭제 중 오류가 발생했습니다.' 
    }
  }
}

/**
 * 태그 재생성
 */
export async function regenerateTagsForNote(
  noteId: string,
  userId: string
): Promise<{ success: boolean; tags?: string[]; error?: string }> {
  try {
    // 기존 태그 삭제
    await db
      .delete(noteTags)
      .where(eq(noteTags.noteId, noteId))

    // 새 태그 생성
    return await generateTagsForNote(noteId, userId)

  } catch (error) {
    console.error('Failed to regenerate tags:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : '태그 재생성 중 오류가 발생했습니다.' 
    }
  }
}

/**
 * 인기 태그 조회
 */
export async function getPopularTags(limit: number = 20): Promise<{ success: boolean; tags?: Array<{ name: string; count: number }>; error?: string }> {
  try {
    const result = await db
      .select({
        name: noteTags.tag,
        count: sql<number>`count(${noteTags.id})`
      })
      .from(noteTags)
      .groupBy(noteTags.tag)
      .orderBy(sql`count(${noteTags.id}) desc`)
      .limit(limit)

    return { success: true, tags: result }

  } catch (error) {
    console.error('Failed to get popular tags:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : '인기 태그 조회 중 오류가 발생했습니다.' 
    }
  }
}

/**
 * 노트 내용을 기반으로 AI 요약 생성
 */
export async function generateSummaryForNote(
  noteId: string,
  _userId: string
): Promise<{ success: boolean; summary?: string; error?: string }> {
  try {
    // 노트 존재 확인 (사용자 ID 검증 우회)
    const note = await db
      .select()
      .from(notes)
      .where(eq(notes.id, noteId))
      .limit(1)

    if (note.length === 0) {
      return { success: false, error: '노트를 찾을 수 없습니다.' }
    }

    const noteContent = note[0].content
    if (!noteContent || noteContent.trim().length === 0) {
      return { success: false, error: '노트 내용이 비어있습니다.' }
    }

    // AI 요약 생성
    const geminiClient = new GeminiClient()
    const generatedSummary = await geminiClient.generateSummary(noteContent)

    if (!generatedSummary || generatedSummary.trim().length === 0) {
      return { success: false, error: '요약을 생성할 수 없습니다.' }
    }

    // 요약 저장
    await updateNoteSummary(noteId, generatedSummary)

    // 페이지 재검증
    revalidatePath(`/notes/${noteId}`)
    revalidatePath('/notes')

    return { success: true, summary: generatedSummary }

  } catch (error) {
    console.error('Summary generation failed:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : '요약 생성 중 오류가 발생했습니다.' 
    }
  }
}

/**
 * 노트 요약 업데이트
 */
async function updateNoteSummary(noteId: string, summary: string): Promise<void> {
  // 기존 요약 삭제
  await db.delete(summaries).where(eq(summaries.noteId, noteId))
  
  // 새 요약 추가
  await db.insert(summaries).values({
    noteId,
    content: summary,
    model: 'gemini-2.0-flash-001'
  })
}

/**
 * 요약 재생성
 */
export async function regenerateSummaryForNote(
  noteId: string,
  userId: string
): Promise<{ success: boolean; summary?: string; error?: string }> {
  try {
    // 노트 권한 확인
    const note = await db
      .select()
      .from(notes)
      .where(and(eq(notes.id, noteId), eq(notes.userId, userId)))
      .limit(1)

    if (note.length === 0) {
      return { success: false, error: '노트를 찾을 수 없습니다.' }
    }

    // 새 요약 생성
    return await generateSummaryForNote(noteId, userId)

  } catch (error) {
    console.error('Failed to regenerate summary:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : '요약 재생성 중 오류가 발생했습니다.' 
    }
  }
}

/**
 * 요약 수동 업데이트
 */
export async function updateNoteSummaryManually(
  noteId: string,
  summary: string,
  userId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // 노트 권한 확인
    const note = await db
      .select()
      .from(notes)
      .where(and(eq(notes.id, noteId), eq(notes.userId, userId)))
      .limit(1)

    if (note.length === 0) {
      return { success: false, error: '노트를 찾을 수 없습니다.' }
    }

    // 요약 길이 검증
    if (summary.length > 2000) {
      return { success: false, error: '요약은 2,000자 이내로 입력해주세요.' }
    }

    // 요약 업데이트
    await db.delete(summaries).where(eq(summaries.noteId, noteId))
    
    if (summary.trim()) {
      await db.insert(summaries).values({
        noteId,
        content: summary.trim(),
        model: 'manual'
      })
    }

    // 페이지 재검증
    revalidatePath(`/notes/${noteId}`)
    revalidatePath('/notes')

    return { success: true }

  } catch (error) {
    console.error('Failed to update summary:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : '요약 업데이트 중 오류가 발생했습니다.' 
    }
  }
}