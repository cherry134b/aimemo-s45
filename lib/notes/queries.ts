import { createClient } from '@/lib/supabase/server'
import { db } from '@/lib/db/connection'
import { notes, type Note } from '@/lib/db/schema/notes'
import { noteTags } from '@/lib/db/schema/tags'
import { summaries } from '@/lib/db/schema/summaries'
import { eq, desc, asc, count, or, ilike, sql } from 'drizzle-orm'

export async function getUserNotes() {
    const supabase = await createClient()

    const {
        data: { user },
        error
    } = await supabase.auth.getUser()

    if (error || !user) {
        return []
    }

    try {
        const userNotes = await db
            .select()
            .from(notes)
            .where(eq(notes.userId, user.id))
            .orderBy(desc(notes.updatedAt))

        return userNotes
    } catch (error) {
        console.error('노트 조회 실패:', error)
        return []
    }
}

export async function getUserNotesWithSummaryAndTags() {
    const supabase = await createClient()

    const {
        data: { user },
        error
    } = await supabase.auth.getUser()

    if (error || !user) {
        return []
    }

    try {
        // 노트와 요약을 함께 조회
        const notesWithSummary = await db
            .select({
                id: notes.id,
                userId: notes.userId,
                title: notes.title,
                content: notes.content,
                createdAt: notes.createdAt,
                updatedAt: notes.updatedAt,
                summary: summaries.content
            })
            .from(notes)
            .leftJoin(summaries, eq(notes.id, summaries.noteId))
            .where(eq(notes.userId, user.id))
            .orderBy(desc(notes.updatedAt))

        // 각 노트의 태그를 조회
        const notesWithTags = await Promise.all(
            notesWithSummary.map(async (note) => {
                const tags = await db
                    .select({
                        id: noteTags.id,
                        name: noteTags.tag
                    })
                    .from(noteTags)
                    .where(eq(noteTags.noteId, note.id))

                return {
                    ...note,
                    tags
                }
            })
        )

        return notesWithTags
    } catch (error) {
        console.error('노트 조회 실패:', error)
        return []
    }
}

export async function getNoteById(noteId: string) {
    const supabase = await createClient()

    const {
        data: { user },
        error
    } = await supabase.auth.getUser()

    if (error || !user) {
        return null
    }

    try {
        const [note] = await db
            .select()
            .from(notes)
            .where(eq(notes.id, noteId))
            .limit(1)

        // 노트가 존재하고 사용자 소유인지 확인
        if (!note || note.userId !== user.id) {
            return null
        }

        return note
    } catch (error) {
        console.error('노트 조회 실패:', error)
        return null
    }
}

export type NotesSort = 'newest' | 'oldest' | 'title'

function resolveOrderBy(sort: NotesSort) {
    switch (sort) {
        case 'oldest':
            return asc(notes.updatedAt)
        case 'title':
            return asc(notes.title)
        case 'newest':
        default:
            return desc(notes.updatedAt)
    }
}

export async function getUserNotesPaginated({
    page,
    limit,
    sort
}: {
    page: number
    limit: number
    sort: NotesSort
}): Promise<{ notes: Note[]; totalCount: number }> {
    const supabase = await createClient()

    const {
        data: { user },
        error
    } = await supabase.auth.getUser()

    if (error || !user) {
        return { notes: [], totalCount: 0 }
    }

    const safePage = Number.isFinite(page) && page > 0 ? Math.floor(page) : 1
    const safeLimit =
        Number.isFinite(limit) && limit > 0 ? Math.floor(limit) : 12
    const offset = (safePage - 1) * safeLimit

    try {
        // 먼저 노트만 조회 (summaries 테이블이 없을 수 있으므로)
        const notesData = await Promise.race([
            db
                .select({
                    id: notes.id,
                    userId: notes.userId,
                    title: notes.title,
                    content: notes.content,
                    createdAt: notes.createdAt,
                    updatedAt: notes.updatedAt
                })
                .from(notes)
                .where(eq(notes.userId, user.id))
                .orderBy(resolveOrderBy(sort))
                .limit(safeLimit)
                .offset(offset),
            new Promise((_, reject) => 
                setTimeout(() => reject(new Error('Database timeout')), 10000)
            )
        ]) as typeof notes[]

        // 각 노트의 요약과 태그를 개별적으로 조회
        const notesWithTags = await Promise.all(
            notesData.map(async (note) => {
                try {
                    // 요약 조회 (테이블이 존재하지 않을 수 있으므로 try-catch로 처리)
                    const summaryResult = await db
                        .select({ content: summaries.content })
                        .from(summaries)
                        .where(eq(summaries.noteId, note.id))
                        .limit(1)
                    
                    const summary = summaryResult[0]?.content || null

                    // 태그 조회
                    const tags = await db
                        .select({
                            id: noteTags.id,
                            name: noteTags.tag
                        })
                        .from(noteTags)
                        .where(eq(noteTags.noteId, note.id))

                    return {
                        ...note,
                        summary,
                        tags
                    }
                } catch (error) {
                    // summaries 테이블이 없거나 다른 오류가 발생한 경우
                    console.warn(`요약 조회 실패 (노트 ${note.id}):`, error)
                    
                    // 태그만 조회
                    const tags = await db
                        .select({
                            id: noteTags.id,
                            name: noteTags.tag
                        })
                        .from(noteTags)
                        .where(eq(noteTags.noteId, note.id))

                    return {
                        ...note,
                        summary: null,
                        tags
                    }
                }
            })
        )

        const [total] = await Promise.all([
            db
                .select({ value: count() })
                .from(notes)
                .where(eq(notes.userId, user.id))
        ])

        const totalCount = Number((total as unknown as { value: number }[])?.[0]?.value ?? 0)
        return { notes: notesWithTags as unknown as Note[], totalCount }
    } catch (error) {
        console.error('노트 페이지네이션 조회 실패:', error)
        
        // 데이터베이스 연결 타임아웃인 경우 빈 결과 반환
        if (error instanceof Error && (
            error.message.includes('timeout') || 
            error.message.includes('ETIMEDOUT') ||
            error.message.includes('CONNECT_TIMEOUT')
        )) {
            console.warn('데이터베이스 연결 타임아웃 - 빈 결과 반환')
            return { notes: [], totalCount: 0 }
        }
        
        return { notes: [], totalCount: 0 }
    }
}

export async function searchUserNotes({
    query,
    page,
    limit,
    sort
}: {
    query: string
    page: number
    limit: number
    sort: NotesSort
}): Promise<{ notes: Note[]; totalCount: number }> {
    const supabase = await createClient()

    const {
        data: { user },
        error
    } = await supabase.auth.getUser()

    if (error || !user) {
        return { notes: [], totalCount: 0 }
    }

    // 검색어가 없으면 기본 조회
    if (!query.trim()) {
        return getUserNotesPaginated({ page, limit, sort })
    }

    const safePage = Number.isFinite(page) && page > 0 ? Math.floor(page) : 1
    const safeLimit =
        Number.isFinite(limit) && limit > 0 ? Math.floor(limit) : 12
    const offset = (safePage - 1) * safeLimit

    const searchPattern = `%${query.trim()}%`

    try {
        // 검색 조건 구성
        const searchCondition = or(
            ilike(notes.title, searchPattern),
            ilike(notes.content, searchPattern)
        )

        // 정렬 조건 - 제목 매치 우선, 그 다음 기존 정렬
        const orderBy = [
            // 제목에 검색어가 있으면 우선순위 1, 아니면 2
            sql`CASE WHEN ${notes.title} ILIKE ${searchPattern} THEN 1 ELSE 2 END`,
            resolveOrderBy(sort)
        ]

        const [rows, total] = await Promise.all([
            Promise.race([
                db
                    .select({
                        id: notes.id,
                        userId: notes.userId,
                        title: notes.title,
                        content: notes.content,
                        createdAt: notes.createdAt,
                        updatedAt: notes.updatedAt
                    })
                    .from(notes)
                    .where(sql`${eq(notes.userId, user.id)} AND ${searchCondition}`)
                    .orderBy(...orderBy)
                    .limit(safeLimit)
                    .offset(offset),
                new Promise((_, reject) => 
                    setTimeout(() => reject(new Error('Database timeout')), 10000)
                )
            ]) as unknown as typeof notes[],
            Promise.race([
                db
                    .select({ value: count() })
                    .from(notes)
                    .where(sql`${eq(notes.userId, user.id)} AND ${searchCondition}`),
                new Promise((_, reject) => 
                    setTimeout(() => reject(new Error('Database timeout')), 10000)
                )
            ]) as unknown as typeof notes[]
        ])

        // 각 노트의 요약과 태그를 개별적으로 조회
        const notesWithTags = await Promise.all(
            rows.map(async (note) => {
                try {
                    // 요약 조회 (테이블이 존재하지 않을 수 있으므로 try-catch로 처리)
                    const summaryResult = await db
                        .select({ content: summaries.content })
                        .from(summaries)
                        .where(eq(summaries.noteId, note.id))
                        .limit(1)
                    
                    const summary = summaryResult[0]?.content || null

                    // 태그 조회
                    const tags = await db
                        .select({
                            id: noteTags.id,
                            name: noteTags.tag
                        })
                        .from(noteTags)
                        .where(eq(noteTags.noteId, note.id))

                    return {
                        ...note,
                        summary,
                        tags
                    }
                } catch (error) {
                    // summaries 테이블이 없거나 다른 오류가 발생한 경우
                    console.warn(`요약 조회 실패 (노트 ${note.id}):`, error)
                    
                    // 태그만 조회
                    const tags = await db
                        .select({
                            id: noteTags.id,
                            name: noteTags.tag
                        })
                        .from(noteTags)
                        .where(eq(noteTags.noteId, note.id))

                    return {
                        ...note,
                        summary: null,
                        tags
                    }
                }
            })
        )

        const totalCount = Number((total as unknown as { value: number }[])?.[0]?.value ?? 0)
        return { notes: notesWithTags as unknown as Note[], totalCount }
    } catch (error) {
        console.error('노트 검색 실패:', error)
        
        // 데이터베이스 연결 타임아웃인 경우 빈 결과 반환
        if (error instanceof Error && (
            error.message.includes('timeout') || 
            error.message.includes('ETIMEDOUT') ||
            error.message.includes('CONNECT_TIMEOUT')
        )) {
            console.warn('데이터베이스 연결 타임아웃 - 빈 결과 반환')
            return { notes: [], totalCount: 0 }
        }
        
        return { notes: [], totalCount: 0 }
    }
}
