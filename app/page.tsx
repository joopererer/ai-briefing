'use client';

import React, { useMemo, useRef, useState } from 'react';
import { domToPng } from 'modern-screenshot';
import { Download } from 'lucide-react';
import { parseBriefing } from '@/lib/parseBriefing';
import { CategoryKey } from '@/types/briefing';
import { FrontPageCard } from '@/components/cards/FrontPageCard';
import { ParisTicketCard } from '@/components/cards/ParisTicketCard';
import { NewsFlashCard } from '@/components/cards/NewsFlashCard';
import { FunNoteCard } from '@/components/cards/FunNoteCard';

type TabKey = 'front' | CategoryKey;

const TABS: Array<{ key: TabKey; label: string }> = [
    { key: 'front', label: '📰 头版' },
    { key: 'paris_event', label: '🎟️ 巴黎活动' },
    { key: 'tech', label: '💻 科技' },
    { key: 'society', label: '🌍 社会' },
    { key: 'fun', label: '😄 趣闻' },
];

function ExportableBox({
                           filename,
                           children,
                       }: {
    filename: string;
    children: React.ReactNode;
}) {
    const ref = useRef<HTMLDivElement>(null);
    const [exporting, setExporting] = useState(false);

    const handleExport = async () => {
        if (!ref.current) return;
        setExporting(true);
        try {
            const dataUrl = await domToPng(ref.current, { scale: 2 });
            const link = document.createElement('a');
            link.download = `${filename}.png`;
            link.href = dataUrl;
            link.click();
        } finally {
            setExporting(false);
        }
    };

    return (
        <div className="inline-flex flex-col items-start gap-2">
            <button
                onClick={handleExport}
                disabled={exporting}
                className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-slate-900 text-white hover:bg-slate-700 disabled:opacity-50 cursor-pointer"
            >
                <Download className="w-3.5 h-3.5" />
                {exporting ? '生成中...' : '导出高清 PNG'}
            </button>
            <div ref={ref}>{children}</div>
        </div>
    );
}

export default function HomePage() {
    const [rawText, setRawText] = useState('');
    const [activeTab, setActiveTab] = useState<TabKey>('front');

    const parsed = useMemo(() => parseBriefing(rawText), [rawText]);

    const filteredItems = useMemo(() => {
        if (activeTab === 'front') return [];
        return parsed.items.filter((i) => i.category === activeTab);
    }, [parsed.items, activeTab]);

    return (
        <main className="min-h-screen bg-slate-100 p-6 md:p-10">
            <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* 左侧：粘贴区 */}
                <section className="lg:col-span-5 flex flex-col gap-3">
                    <h1 className="text-xl font-bold text-slate-900">AI 早晚报 · 卡片生成器</h1>
                    <p className="text-xs text-slate-500">
                        粘贴 Claude 定时任务生成的 Markdown 全文，右侧切换板块预览并导出分享图。
                    </p>
                    <textarea
                        value={rawText}
                        onChange={(e) => setRawText(e.target.value)}
                        placeholder="在这里粘贴你的早报 / 晚报全文..."
                        className="w-full h-[640px] p-4 rounded-xl border border-slate-300 bg-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                </section>

                {/* 右侧：Tab + 卡片预览区 */}
                <section className="lg:col-span-7 flex flex-col gap-6">
                    {!rawText.trim() ? (
                        <div className="h-[640px] rounded-xl border-2 border-dashed border-slate-300 flex items-center justify-center text-slate-400 text-sm">
                            等待粘贴内容...
                        </div>
                    ) : (
                        <>
                            {/* 板块切换栏 */}
                            <div className="flex flex-wrap gap-2">
                                {TABS.map((tab) => {
                                    const count =
                                        tab.key === 'front'
                                            ? parsed.highlights.length > 0 ? 1 : 0
                                            : parsed.items.filter((i) => i.category === tab.key).length;
                                    const isActive = activeTab === tab.key;
                                    return (
                                        <button
                                            key={tab.key}
                                            onClick={() => setActiveTab(tab.key)}
                                            className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                                                isActive
                                                    ? 'bg-slate-900 text-white'
                                                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                                            }`}
                                        >
                                            {tab.label} ({count})
                                        </button>
                                    );
                                })}
                            </div>

                            {/* 卡片展示区 */}
                            <div className="flex flex-wrap gap-6 items-start">
                                {activeTab === 'front' && parsed.highlights.length > 0 && (
                                    <ExportableBox filename={`briefing-${parsed.date || 'today'}`}>
                                        <FrontPageCard data={parsed} />
                                    </ExportableBox>
                                )}

                                {activeTab === 'paris_event' &&
                                    filteredItems.map((item) => (
                                        <ExportableBox key={item.id} filename={`paris-${item.rank}`}>
                                            <ParisTicketCard item={item} dateLabel={parsed.date} />
                                        </ExportableBox>
                                    ))}

                                {(activeTab === 'tech' || activeTab === 'society') &&
                                    filteredItems.map((item) => (
                                        <ExportableBox key={item.id} filename={`${item.category}-${item.rank}`}>
                                            <NewsFlashCard item={item} dateLabel={parsed.date} />
                                        </ExportableBox>
                                    ))}

                                {activeTab === 'fun' &&
                                    filteredItems.map((item) => (
                                        <ExportableBox key={item.id} filename={`fun-${item.rank}`}>
                                            <FunNoteCard item={item} dateLabel={parsed.date} />
                                        </ExportableBox>
                                    ))}
                            </div>
                        </>
                    )}
                </section>
            </div>
        </main>
    );
}