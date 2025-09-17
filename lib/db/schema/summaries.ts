// lib/db/schema/summaries.ts
// 요약 데이터 테이블 스키마 정의
// AI 생성 요약을 별도 테이블로 관리하여 노트와 분리하기 위해 존재
// 요약 히스토리 관리와 모델 정보 추적을 가능하게 함

import { pgTable, uuid, text, timestamp } from 'drizzle-orm/pg-core'
import { createInsertSchema, createSelectSchema } from 'drizzle-zod'
import { notes } from './notes'

export const summaries = pgTable('summaries', {
  id: uuid('id').defaultRandom().primaryKey(),
  noteId: uuid('note_id').references(() => notes.id, { onDelete: 'cascade' }).notNull(),
  model: text('model').notNull().default('gemini-2.0-flash-001'),
  content: text('content').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
})

// Zod 스키마 자동 생성
export const insertSummarySchema = createInsertSchema(summaries, {
  content: z => z
    .min(1, '요약 내용을 입력해주세요')
    .max(2000, '요약은 2,000자 이내로 입력해주세요'),
  model: z => z.max(50, '모델명은 50자 이내로 입력해주세요')
})

export const selectSummarySchema = createSelectSchema(summaries)

export type Summary = typeof summaries.$inferSelect
export type NewSummary = typeof summaries.$inferInsert
