import React from 'react';
import { notFound } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { BriefingItem, CategoryKey } from '@/types/briefing';

const SECTION_META: Array<{ key: CategoryKey; label: string }> = [
    { key: 'tech', label: '💻 科技' },
    { key: 'society', label: '🌍 社会' },
    { key: 'fun', label: '😄 趣闻' },
    { key: 'paris_event', label: '🎟️ 巴黎近期活动' },
];

export const instant = false;

export default async function IssuePage({
                                            params,
                                        }: {
    params: Promise<{ slug: string }>;
}) {
    const { slug } = await params;

    const { data: issue } = await supabase
        .from('issues')
        .select('*')
        .eq('slug', slug)
        .single();

    if (!issue) notFound();

    const { data: items } = await supabase
        .from('items')
        .select('*')
        .eq('issue_id', issue.id)
        .order('rank', { ascending: true });

    const allItems = (items ?? []) as BriefingItem[];

    return (
        <main className="min-h-screen bg-[#FAF8F5] text-slate-900 py-10 px-4">
            <article className="max-w-2xl mx-auto space-y-10">
                {/* 顶部报头 */}
                <header className="border-b-2 border-slate-900 pb-5">
                    <p className="text-xs font-mono uppercase tracking-widest text-slate-500">
                        {issue.edition === 'morning' ? 'MORNING BRIEFING' : 'EVENING BRIEFING'} · PARIS
                    </p>
                    <h1 className="text-3xl font-serif font-bold mt-2">{issue.title}</h1>
                    {issue.time_window && (
                        <p className="text-xs text-slate-500 mt-2">覆盖：{issue.time_window}</p>
                    )}
                </header>

                {/* 今日要点 */}
                {Array.isArray(issue.highlights) && issue.highlights.length > 0 && (
                    <section className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs">
                        <h2 className="text-xs font-bold uppercase tracking-widest text-amber-800 mb-4">
                            今日要点
                        </h2>
                        <ol className="space-y-3">
                            {issue.highlights.map((hl: string, i: number) => (
                                <li key={i} className="flex gap-3 text-[15px] leading-relaxed">
                                    <span className="font-serif font-bold text-amber-800">0{i + 1}</span>
                                    <span>{hl}</span>
                                </li>
                            ))}
                        </ol>
                    </section>
                )}

                {/* 各板块内容 */}
                {SECTION_META.map((sec) => {
                    const secItems = allItems.filter((i) => i.category === sec.key);
                    if (secItems.length === 0) return null;

                    return (
                        <section key={sec.key} className="space-y-5">
                            <h2 className="text-lg font-bold border-b border-stone-200 pb-2">
                                {sec.label}
                            </h2>
                            <div className="space-y-5">
                                {secItems.map((item) => (
                                    <div
                                        key={item.id}
                                        className="bg-white p-5 rounded-xl border border-stone-200/80 space-y-2.5"
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <h3 className="font-bold text-base leading-snug">
                                                {item.rank}. {item.title} {item.featured ? '⭐' : ''}
                                            </h3>
                                            {item.meta?.price && (
                                                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                          {item.meta.price}
                        </span>
                                            )}
                                        </div>

                                        {(item.meta?.date || item.meta?.location) && (
                                            <div className="text-xs text-slate-500 flex flex-wrap gap-x-4 gap-y-1">
                                                {item.meta?.date && <span>📅 {item.meta.date}</span>}
                                                {item.meta?.location && <span>📍 {item.meta.location}</span>}
                                            </div>
                                        )}

                                        {item.summary && (
                                            <p className="text-sm leading-relaxed text-slate-700">
                                                {item.summary}
                                            </p>
                                        )}

                                        {item.sources?.length > 0 && (
                                            <div className="pt-1 flex flex-wrap gap-2 text-xs text-slate-400">
                                                {item.sources.map((s, idx) =>
                                                    s.url ? (
                                                        <a
                                                            key={idx}
                                                            href={s.url}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="underline hover:text-slate-700"
                                                        >
                                                            {s.name}
                                                        </a>
                                                    ) : (
                                                        <span key={idx}>{s.name}</span>
                                                    )
                                                )}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </section>
                    );
                })}

                <footer className="text-center text-xs text-slate-400 pt-8 border-t border-stone-200">
                    AI 每日策展 · 定时自动生成
                </footer>
            </article>
        </main>
    );
}