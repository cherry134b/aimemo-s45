import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { LogoutDialog } from '@/components/auth/logout-dialog'
import { PenTool, Search, Tag, Download, FileText } from 'lucide-react'
import Link from 'next/link'
import { getUserNotesPaginated } from '@/lib/notes/queries'
import { formatDate } from '@/lib/utils/date'

export default async function HomePage() {
    // 로그인 확인 - getUser()를 사용하여 서버에서 인증 확인
    const supabase = await createClient()
    const {
        data: { user },
        error
    } = await supabase.auth.getUser()

    if (error || !user) {
        redirect('/signin')
    }

    // 최근 노트 6개 가져오기
    const { notes } = await getUserNotesPaginated({
        page: 1,
        limit: 6,
        sort: 'newest'
    })

    return (
        <div className="min-h-screen bg-gray-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* 헤더 */}
                <div className="mb-8">
                    <div className="flex items-center justify-between">
                        <div>
                            <h1 className="text-3xl font-bold text-gray-900">
                                AI 메모장
                            </h1>
                            <p className="text-gray-600 mt-1">
                                안녕하세요, {user.email}님! 👋
                            </p>
                        </div>
                        <LogoutDialog />
                    </div>
                </div>

                {/* 환영 메시지 */}
                <Card className="mb-8 bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
                    <CardHeader>
                        <CardTitle className="text-blue-900">
                            {notes.length > 0 
                                ? '메모를 계속 작성해보세요!' 
                                : '대시보드에 오신 것을 환영합니다!'
                            }
                        </CardTitle>
                        <CardDescription className="text-blue-700">
                            {notes.length > 0 
                                ? 'AI의 도움을 받아 더 많은 메모를 작성해보세요.'
                                : 'AI의 도움을 받아 똑똑하게 메모를 관리해보세요.'
                            }
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Link href="/notes/new">
                            <Button className="bg-blue-600 hover:bg-blue-700">
                                {notes.length > 0 ? '새 메모 작성하기' : '첫 번째 메모 작성하기'}
                            </Button>
                        </Link>
                    </CardContent>
                </Card>

                {/* 기능 카드들 */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    <Card className="hover:shadow-lg transition-shadow">
                        <CardHeader className="pb-4">
                            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-3">
                                <PenTool className="w-6 h-6 text-green-600" />
                            </div>
                            <CardTitle className="text-lg">메모 작성</CardTitle>
                            <CardDescription>
                                텍스트 및 음성으로 메모를 작성하세요
                            </CardDescription>
                        </CardHeader>
                    </Card>

                    <Card className="hover:shadow-lg transition-shadow">
                        <CardHeader className="pb-4">
                            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-3">
                                <Tag className="w-6 h-6 text-purple-600" />
                            </div>
                            <CardTitle className="text-lg">AI 태깅</CardTitle>
                            <CardDescription>
                                AI가 자동으로 태그를 생성합니다
                            </CardDescription>
                        </CardHeader>
                    </Card>

                    <Card className="hover:shadow-lg transition-shadow">
                        <CardHeader className="pb-4">
                            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mb-3">
                                <Search className="w-6 h-6 text-orange-600" />
                            </div>
                            <CardTitle className="text-lg">
                                스마트 검색
                            </CardTitle>
                            <CardDescription>
                                강력한 검색과 필터링 기능
                            </CardDescription>
                        </CardHeader>
                    </Card>

                    <Card className="hover:shadow-lg transition-shadow">
                        <CardHeader className="pb-4">
                            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-3">
                                <Download className="w-6 h-6 text-blue-600" />
                            </div>
                            <CardTitle className="text-lg">
                                데이터 내보내기
                            </CardTitle>
                            <CardDescription>
                                메모를 다양한 형식으로 내보내기
                            </CardDescription>
                        </CardHeader>
                    </Card>
                </div>

                {/* 최근 메모 */}
                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <div>
                                <CardTitle>최근 메모</CardTitle>
                                <CardDescription>
                                    {notes.length > 0 
                                        ? `총 ${notes.length}개의 최근 메모` 
                                        : '아직 작성된 메모가 없습니다'
                                    }
                                </CardDescription>
                            </div>
                            {notes.length > 0 && (
                                <Link href="/notes">
                                    <Button variant="outline" size="sm">
                                        모든 메모 보기
                                    </Button>
                                </Link>
                            )}
                        </div>
                    </CardHeader>
                    <CardContent>
                        {notes.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {notes.map((note) => (
                                    <Link 
                                        key={note.id} 
                                        href={`/notes/${note.id}`}
                                        className="block"
                                    >
                                        <Card className="hover:shadow-md transition-shadow cursor-pointer">
                                            <CardHeader className="pb-3">
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="flex-1 min-w-0">
                                                        <CardTitle className="text-lg line-clamp-2 leading-tight">
                                                            {note.title || '제목 없음'}
                                                        </CardTitle>
                                                        <CardDescription className="text-sm mt-1">
                                                            {formatDate(note.updatedAt)}
                                                        </CardDescription>
                                                    </div>
                                                    <FileText className="w-5 h-5 text-gray-400 flex-shrink-0" />
                                                </div>
                                            </CardHeader>
                                            <CardContent className="pt-0">
                                                <p className="text-sm text-gray-600 line-clamp-3">
                                                    {note.content || '내용이 없습니다'}
                                                </p>
                                            </CardContent>
                                        </Card>
                                    </Link>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-12">
                                <PenTool className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                                <h3 className="text-lg font-medium text-gray-900 mb-2">
                                    첫 번째 메모를 작성해보세요
                                </h3>
                                <p className="text-gray-500 mb-6">
                                    AI가 자동으로 요약하고 태그를 생성해드립니다
                                </p>
                                <Link href="/notes/new">
                                    <Button>메모 작성하기</Button>
                                </Link>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}

export const metadata = {
    title: 'AI 메모장 - 똑똑한 메모 관리',
    description: 'AI의 도움을 받아 효율적으로 메모를 관리하세요'
}
