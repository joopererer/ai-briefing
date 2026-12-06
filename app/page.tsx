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
import { FrameRatio, FrameTheme, ShareFrame } from '@/components/cards/ShareFrame';

type TabKey = 'front' | CategoryKey;

const TABS: Array<{ key: TabKey; label: string; theme: FrameTheme }> = [
    { key: 'front', label: '📰 头版', theme: 'paper' },
    { key: 'tech', label: '💻 科技', theme: 'dark' },
    { key: 'society', label: '🌍 社会', theme: 'dark' },
    { key: 'fun', label: '😄 趣闻', theme: 'warm' },
    { key: 'paris_event', label: '🎟️ 巴黎活动', theme: 'slate' },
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
            <div ref={ref} className="rounded-xl overflow-hidden shadow-md">
                {children}
            </div>
        </div>
    );
}

export default function HomePage() {
    const [rawText, setRawText] = useState('');
    const [activeTab, setActiveTab] = useState<TabKey>('front');

    // 视觉与水印配置
    const [brandName, setBrandName] = useState('Jiawei 的每日早晚报');
    const [qrUrl, setQrUrl] = useState('https://example.com');
    const [ratio, setRatio] = useState<FrameRatio>('auto');
    const [showQr, setShowQr] = useState(true);

    const parsed = useMemo(() => parseBriefing(rawText), [rawText]);
    const currentTheme = TABS.find((t) => t.key === activeTab)?.theme ?? 'paper';

    const filteredItems = useMemo(() => {
        if (activeTab === 'front') return [];
        return parsed.items.filter((i) => i.category === activeTab);
    }, [parsed.items, activeTab]);

    // 发布
    const [publishSecret, setPublishSecret] = useState('');
    const [publishing, setPublishing] = useState(false);
    const [publishedUrl, setPublishedUrl] = useState('');

    const handlePublish = async () => {
        if (!parsed.date || parsed.items.length === 0) return;
        setPublishing(true);
        try {
            const res = await fetch('/api/publish', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ secret: publishSecret, data: parsed }),
            });
            const json = await res.json();
            if (!res.ok) {
                alert(json.error || '发布失败');
                return;
            }
            const fullUrl = `${window.location.origin}${json.url}`;
            setPublishedUrl(fullUrl);
            setQrUrl(fullUrl); // 发布成功后，自动把右侧卡片二维码指向这一期的真实链接！
        } finally {
            setPublishing(false);
        }
    };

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
                    <div className="flex items-center gap-2">
                        <input
                            type="password"
                            value={publishSecret}
                            onChange={(e) => setPublishSecret(e.target.value)}
                            placeholder="输入发布口令"
                            className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs w-36 focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                        <button
                            onClick={handlePublish}
                            disabled={publishing || !parsed.date}
                            className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                        >
                            {publishing ? '发布中...' : '一键发布到网页'}
                        </button>
                        {publishedUrl && (
                            <a
                                href={publishedUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs text-emerald-700 underline truncate"
                            >
                                打开已发布页面 ↗
                            </a>
                        )}
                    </div>
                </section>

                {/* 右侧：配置条 + Tab + 卡片预览区 */}
                <section className="lg:col-span-7 flex flex-col gap-5">
                    {/* 视觉与二维码配置栏 */}
                    <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-wrap items-center gap-3 text-xs">
                        <input
                            type="text"
                            value={brandName}
                            onChange={(e) => setBrandName(e.target.value)}
                            placeholder="品牌名称"
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 w-40 focus:outline-none focus:ring-1 focus:ring-slate-900"
                        />
                        <input
                            type="url"
                            value={qrUrl}
                            onChange={(e) => setQrUrl(e.target.value)}
                            placeholder="二维码链接 (https://...)"
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 flex-1 min-w-[180px] focus:outline-none focus:ring-1 focus:ring-slate-900"
                        />
                        <div className="inline-flex rounded-lg border border-slate-200 overflow-hidden">
                            <button
                                onClick={() => setRatio('auto')}
                                className={`px-2.5 py-1.5 cursor-pointer ${
                                    ratio === 'auto' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600'
                                }`}
                            >
                                自适应
                            </button>
                            <button
                                onClick={() => setRatio('3:4')}
                                className={`px-2.5 py-1.5 cursor-pointer ${
                                    ratio === '3:4' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600'
                                }`}
                            >
                                小红书 3:4
                            </button>
                        </div>
                        <label className="inline-flex items-center gap-1.5 text-slate-600 cursor-pointer select-none">
                            <input
                                type="checkbox"
                                checked={showQr}
                                onChange={(e) => setShowQr(e.target.checked)}
                                className="rounded"
                            />
                            二维码水印
                        </label>
                    </div>

                    {!rawText.trim() ? (
                        <div className="h-[560px] rounded-xl border-2 border-dashed border-slate-300 flex items-center justify-center text-slate-400 text-sm">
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
                                        <ShareFrame
                                            theme={currentTheme}
                                            ratio={ratio}
                                            brandName={brandName}
                                            qrUrl={qrUrl}
                                            showQr={showQr}
                                        >
                                            <FrontPageCard data={parsed} />
                                        </ShareFrame>
                                    </ExportableBox>
                                )}

                                {activeTab === 'paris_event' &&
                                    filteredItems.map((item) => (
                                        <ExportableBox key={item.id} filename={`paris-${item.rank}`}>
                                            <ShareFrame
                                                theme={currentTheme}
                                                ratio={ratio}
                                                brandName={brandName}
                                                qrUrl={qrUrl}
                                                showQr={showQr}
                                            >
                                                <ParisTicketCard item={item} dateLabel={parsed.date} />
                                            </ShareFrame>
                                        </ExportableBox>
                                    ))}

                                {(activeTab === 'tech' || activeTab === 'society') &&
                                    filteredItems.map((item) => (
                                        <ExportableBox key={item.id} filename={`${item.category}-${item.rank}`}>
                                            <ShareFrame
                                                theme={currentTheme}
                                                ratio={ratio}
                                                brandName={brandName}
                                                qrUrl={qrUrl}
                                                showQr={showQr}
                                            >
                                                <NewsFlashCard item={item} dateLabel={parsed.date} />
                                            </ShareFrame>
                                        </ExportableBox>
                                    ))}

                                {activeTab === 'fun' &&
                                    filteredItems.map((item) => (
                                        <ExportableBox key={item.id} filename={`fun-${item.rank}`}>
                                            <ShareFrame
                                                theme={currentTheme}
                                                ratio={ratio}
                                                brandName={brandName}
                                                qrUrl={qrUrl}
                                                showQr={showQr}
                                            >
                                                <FunNoteCard item={item} dateLabel={parsed.date} />
                                            </ShareFrame>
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