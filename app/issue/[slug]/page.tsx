import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { BriefingItem, CategoryKey, ParsedBriefing } from '@/types/briefing';
import { ShareCardTrigger } from '@/components/ShareCardTrigger';

const SECTION_META: Array<{ key: CategoryKey; label: string; shortLabel: string }> = [
    { key: 'tech', label: '💻 科技', shortLabel: '💻 科技' },
    { key: 'society', label: '🌍 社会', shortLabel: '🌍 社会' },
    { key: 'fun', label: '😄 趣闻', shortLabel: '😄 趣闻' },
    { key: 'paris_event', label: '🎟️ 巴黎近期活动', shortLabel: '🎟️ 巴黎活动' },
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
    const hasHighlights = Array.isArray(issue.highlights) && issue.highlights.length > 0;

    // 只把有内容的板块放进导航
    const activeSections = SECTION_META.map((sec) => ({
        ...sec,
        items: allItems.filter((i) => i.category === sec.key),
    })).filter((sec) => sec.items.length > 0);

    // 组装一份给头版卡片用的 parsedForFront
    const parsedForFront: ParsedBriefing = {
        edition: issue.edition,
        title: issue.title,
        date: issue.date,
        weekday: issue.weekday ?? '',
        timeWindow: issue.time_window ?? '',
        highlights: Array.isArray(issue.highlights) ? issue.highlights : [],
        items: allItems,
    };

    return (
        <main className="min-h-screen bg-[#FAF8F5] text-slate-900">
            {/* 手机端：顶部横向吸顶快捷导航 */}
            <nav className="lg:hidden sticky top-0 z-20 bg-[#FAF8F5]/95 backdrop-blur border-b border-stone-200 px-4 py-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar">
                <Link
                    href="/"
                    className="text-xs font-medium px-2.5 py-1 rounded-full bg-stone-200/70 text-slate-700 shrink-0"
                >
                    ← 归档
                </Link>
                {hasHighlights && (
                    <a
                        href="#highlights"
                        className="text-xs font-medium px-2.5 py-1 rounded-full bg-white border border-stone-200 text-slate-700 shrink-0"
                    >
                        📰 要点
                    </a>
                )}
                {activeSections.map((sec) => (
                    <a
                        key={sec.key}
                        href={`#${sec.key}`}
                        className="text-xs font-medium px-2.5 py-1 rounded-full bg-white border border-stone-200 text-slate-700 shrink-0"
                    >
                        {sec.shortLabel}
                    </a>
                ))}
            </nav>

            {/* 主体布局：左侧阅读区 + 桌面端右侧悬浮导航 */}
            <div className="max-w-5xl mx-auto py-10 px-4 lg:grid lg:grid-cols-12 lg:gap-10 items-start">
                {/* 正文列 */}
                <article className="lg:col-span-9 space-y-10">
                    {/* 顶部返回与报头 */}
                    <header className="border-b-2 border-slate-900 pb-5">
                        <Link
                            href="/"
                            className="hidden lg:inline-block text-xs text-slate-500 hover:text-slate-900 mb-4"
                        >
                            ← 返回往期列表
                        </Link>
                        <p className="text-xs font-mono uppercase tracking-widest text-slate-500">
                            {issue.edition === 'morning' ? 'MORNING BRIEFING' : 'EVENING BRIEFING'} · PARIS
                        </p>
                        <h1 className="text-3xl font-serif font-bold mt-2">{issue.title}</h1>
                        {issue.time_window && (
                            <p className="text-xs text-slate-500 mt-2">覆盖：{issue.time_window}</p>
                        )}
                    </header>

                    {/* 今日要点 */}
                    {hasHighlights && (
                        <section
                            id="highlights"
                            className="scroll-mt-16 lg:scroll-mt-10 bg-white p-6 rounded-2xl border border-stone-200 shadow-xs"
                        >
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-xs font-bold uppercase tracking-widest text-amber-800">
                                    今日要点
                                </h2>
                                <ShareCardTrigger
                                    type="front"
                                    issueData={parsedForFront}
                                    dateLabel={issue.date}
                                    slug={issue.slug}
                                />
                            </div>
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
                    {activeSections.map((sec) => (
                        <section
                            key={sec.key}
                            id={sec.key}
                            className="scroll-mt-16 lg:scroll-mt-10 space-y-5"
                        >
                            <h2 className="text-lg font-bold border-b border-stone-200 pb-2">
                                {sec.label}
                            </h2>
                            <div className="space-y-5">
                                {sec.items.map((item) => (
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
                                            <div className="pt-2 flex items-center justify-between gap-2 border-t border-stone-100">
                                                <div className="flex flex-wrap gap-2 text-xs text-slate-400">
                                                    {item.sources?.map((s, idx) =>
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
                                                <ShareCardTrigger
                                                    type="item"
                                                    item={item}
                                                    dateLabel={issue.date}
                                                    slug={issue.slug}
                                                />
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </section>
                    ))}

                    <footer className="text-center text-xs text-slate-400 pt-8 border-t border-stone-200">
                        AI 每日策展 · 定时自动生成
                    </footer>
                </article>

                {/* 桌面端：右侧悬浮板块导航 */}
                <aside className="hidden lg:block lg:col-span-3 sticky top-10">
                    <div className="bg-white/80 backdrop-blur p-4 rounded-2xl border border-stone-200/80 space-y-1">
                        <p className="text-[11px] font-mono uppercase tracking-widest text-slate-400 px-2.5 pb-2">
                            板块导航
                        </p>
                        {hasHighlights && (
                            <a
                                href="#highlights"
                                className="flex items-center justify-between px-2.5 py-2 rounded-lg text-sm text-slate-600 hover:bg-stone-100 hover:text-slate-900 transition"
                            >
                                <span>📰 今日要点</span>
                                <span className="text-xs font-mono text-slate-400">
                  {issue.highlights.length}
                </span>
                            </a>
                        )}
                        {activeSections.map((sec) => (
                            <a
                                key={sec.key}
                                href={`#${sec.key}`}
                                className="flex items-center justify-between px-2.5 py-2 rounded-lg text-sm text-slate-600 hover:bg-stone-100 hover:text-slate-900 transition"
                            >
                                <span>{sec.shortLabel}</span>
                                <span className="text-xs font-mono text-slate-400">
                  {sec.items.length}
                </span>
                            </a>
                        ))}
                    </div>
                </aside>
            </div>
        </main>
    );
}