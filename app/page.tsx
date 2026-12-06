import React from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

export const instant = false;

interface IssueSummary {
    id: string;
    slug: string;
    edition: 'morning' | 'evening' | 'unknown';
    title: string;
    date: string;
    weekday: string | null;
    time_window: string | null;
    highlights: string[] | null;
}

export default async function ArchiveHomePage() {
    const { data: issues } = await supabase
        .from('issues')
        .select('id, slug, edition, title, date, weekday, time_window, highlights')
        .order('date', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(30);

    const list = (issues ?? []) as IssueSummary[];

    return (
        <main className="min-h-screen bg-[#FAF8F5] text-slate-900 py-12 px-4">
            <div className="max-w-3xl mx-auto">
                {/* 顶部报头 */}
                <header className="border-b-2 border-slate-900 pb-6 mb-10 flex items-end justify-between gap-4">
                    <div>
                        <p className="text-xs font-mono uppercase tracking-[0.2em] text-slate-500">
                            AI DAILY CURATION · PARIS
                        </p>
                        <h1 className="text-3xl md:text-4xl font-serif font-bold mt-2">
                            Jiawei 的每日早晚报
                        </h1>
                        <p className="text-sm text-slate-600 mt-2">
                            全球科技、时事社会、每日趣闻与巴黎近期活动，每日早晚两期自动更新。
                        </p>
                    </div>
                    <Link
                        href="/studio"
                        className="text-xs font-mono px-3 py-1.5 rounded-lg border border-stone-300 text-slate-600 hover:bg-stone-200/60 shrink-0"
                    >
                        Studio ↗
                    </Link>
                </header>

                {/* 往期列表 */}
                {list.length === 0 ? (
                    <div className="text-center py-20 text-slate-400 text-sm border border-dashed border-stone-300 rounded-2xl">
                        还没有已发布的早晚报，去{' '}
                        <Link href="/studio" className="underline text-slate-700">
                            Studio
                        </Link>{' '}
                        发布第一期吧。
                    </div>
                ) : (
                    <div className="space-y-5">
                        {list.map((issue) => {
                            const isMorning = issue.edition === 'morning';
                            return (
                                <Link
                                    key={issue.id}
                                    href={`/issue/${issue.slug}`}
                                    className="block bg-white p-6 rounded-2xl border border-stone-200/90 hover:border-slate-400 hover:shadow-sm transition group"
                                >
                                    <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span
                        className={`text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-full ${
                            isMorning
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-indigo-100 text-indigo-800'
                        }`}
                    >
                      {isMorning ? '☀️ 早报' : '🌙 晚报'}
                    </span>
                                        <span className="text-xs font-mono text-slate-400">
                      {issue.date} {issue.weekday || ''}
                    </span>
                                    </div>

                                    <h2 className="text-lg font-bold text-slate-900 group-hover:text-amber-800 transition mb-3">
                                        {issue.title}
                                    </h2>

                                    {Array.isArray(issue.highlights) && issue.highlights.length > 0 && (
                                        <ul className="space-y-1.5 text-sm text-slate-600">
                                            {issue.highlights.slice(0, 3).map((hl, idx) => (
                                                <li key={idx} className="flex gap-2 leading-relaxed">
                          <span className="text-stone-400 font-mono text-xs mt-1">
                            0{idx + 1}
                          </span>
                                                    <span className="line-clamp-2">{hl}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </Link>
                            );
                        })}
                    </div>
                )}
            </div>
        </main>
    );
}