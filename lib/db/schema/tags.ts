// lib/db/schema/tags.ts
// 태그 및 노트-태그 연결 테이블 스키마 정의
// 아키텍처 문서에 따른 단순한 태그 구조를 제공하기 위해 존재
// note_tags는 note_id와 tag 문자열로 구성된 단순한 구조

import { pgTable, uuid, text, timestamp, unique } from 'drizzle-orm/pg-core'
import { createInsertSchema, createSelectSchema } from 'drizzle-zod'
import { notes } from './notes'

export const noteTags = pgTable('note_tags', {
  id: uuid('id').defaultRandom().primaryKey(),
  noteId: uuid('note_id').references(() => notes.id, { onDelete: 'cascade' }).notNull(),
  tag: text('tag').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
}, (table) => ({
  uniqueNoteTag: unique().on(table.noteId, table.tag)
}))

// Zod 스키마 자동 생성
export const insertNoteTagSchema = createInsertSchema(noteTags, {
  tag: z => z
    .min(1, '태그를 입력해주세요')
    .max(50, '태그는 50자 이내로 입력해주세요')
    .regex(/^[a-zA-Z0-9가-힣\s_-]+$/, '태그는 영문, 한글, 숫자, 공백, 하이픈, 언더스코어만 사용 가능합니다')
})

export const selectNoteTagSchema = createSelectSchema(noteTags)

export type NoteTag = typeof noteTags.$inferSelect
export type NewNoteTag = typeof noteTags.$inferInsert
