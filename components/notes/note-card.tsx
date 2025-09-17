'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { DeleteNoteButton } from './delete-note-button'
import { HighlightText } from './highlight-text'
import { SummaryPreview } from './summary-preview'
import { formatRelativeDate, getContentPreview } from '@/lib/notes/utils'
import { cn } from '@/lib/utils'
import type { Note } from '@/lib/db/schema/notes'

interface Tag {
    id: string
    name: string
}

interface NoteWithTags extends Note {
    tags?: Tag[]
    summary?: string
}

interface NoteCardProps {
    note: NoteWithTags
    onDelete?: (noteId: string) => void
    searchQuery?: string
    className?: string
}

export function NoteCard({
    note,
    onDelete,
    searchQuery = '',
    className
}: NoteCardProps) {
    const [isDeleted, setIsDeleted] = useState(false)

    const handleDelete = () => {
        setIsDeleted(true)
        if (onDelete) {
            onDelete(note.id)
        }
    }

    if (isDeleted) {
        return null
    }

    return (
        <Card
            className={cn(
                'hover:shadow-lg transition-all duration-200 cursor-pointer h-full group',
                className
            )}
        >
            <Link href={`/notes/${note.id}`} className="block h-full">
                <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                        <CardTitle className="text-lg line-clamp-2 flex-1">
                            <HighlightText
                                text={note.title}
                                highlight={searchQuery}
                            />
                        </CardTitle>
                        <div
                            className="opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={e => e.preventDefault()}
                        >
                            <DeleteNoteButton
                                noteId={note.id}
                                noteTitle={note.title}
                                size="icon"
                                variant="ghost"
                                className="h-8 w-8"
                                onDelete={handleDelete}
                            />
                        </div>
                    </div>
                    <p className="text-sm text-gray-500">
                        {formatRelativeDate(note.updatedAt)}
                    </p>
                </CardHeader>
                <CardContent className="space-y-3">
                    {/* 요약 미리보기 */}
                    {note.summary && (
                        <SummaryPreview 
                            summary={note.summary} 
                            maxLength={80}
                        />
                    )}
                    
                    {/* 내용 미리보기 (요약이 없을 때만) */}
                    {!note.summary && (
                        <HighlightText
                            text={getContentPreview(note.content)}
                            highlight={searchQuery}
                            className="text-gray-700 text-sm line-clamp-3"
                        />
                    )}
                    
                    {/* 태그 표시 */}
                    {note.tags && note.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                            {note.tags.slice(0, 3).map((tag) => (
                                <Badge 
                                    key={tag.id} 
                                    variant="secondary" 
                                    className="text-xs"
                                >
                                    {tag.name}
                                </Badge>
                            ))}
                            {note.tags.length > 3 && (
                                <Badge variant="outline" className="text-xs">
                                    +{note.tags.length - 3}
                                </Badge>
                            )}
                        </div>
                    )}
                </CardContent>
            </Link>
        </Card>
    )
}
