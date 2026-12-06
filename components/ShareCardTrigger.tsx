'use client';

import React, { useRef, useState } from 'react';
import { domToPng } from 'modern-screenshot';
import { Download, Share2, X } from 'lucide-react';
import { BriefingItem, ParsedBriefing } from '@/types/briefing';
import { FrontPageCard } from '@/components/cards/FrontPageCard';
import { ParisTicketCard } from '@/components/cards/ParisTicketCard';
import { NewsFlashCard } from '@/components/cards/NewsFlashCard';
import { FunNoteCard } from '@/components/cards/FunNoteCard';
import { FrameRatio, FrameTheme, ShareFrame } from '@/components/cards/ShareFrame';

interface Props {
    type: 'front' | 'item';
    issueData?: ParsedBriefing;
    item?: BriefingItem;
    dateLabel: string;
    slug: string;
}

const THEME_MAP: Record<string, FrameTheme> = {
    front: 'paper',
    paris_event: 'slate',
    tech: 'dark',
    society: 'dark',
    fun: 'warm',
};

export const ShareCardTrigger: React.FC<Props> = ({
                                                      type,
                                                      issueData,
                                                      item,
                                                      dateLabel,
                                                      slug,
                                                  }) => {
    const [open, setOpen] = useState(false);
    const [ratio, setRatio] = useState<FrameRatio>('auto');
    const [exporting, setExporting] = useState(false);
    const cardRef = useRef<HTMLDivElement>(null);

    const theme: FrameTheme =
        type === 'front' ? 'paper' : THEME_MAP[item?.category ?? 'tech'] ?? 'dark';

    const qrUrl =
        typeof window !== 'undefined'
            ? `${window.location.origin}/issue/${slug}`
            : `https://ai-briefing-ecru.vercel.app/issue/${slug}`;

    const handleDownload = async () => {
        if (!cardRef.current) return;
        setExporting(true);
        try {
            const dataUrl = await domToPng(cardRef.current, { scale: 2 });
            const link = document.createElement('a');
            link.download =
                type === 'front'
                    ? `briefing-${dateLabel || slug}.png`
                    : `${item?.category ?? 'news'}-${item?.rank ?? 1}.png`;
            link.href = dataUrl;
            link.click();
        } finally {
            setExporting(false);
        }
    };

    const renderCard = () => {
        if (type === 'front' && issueData) {
            return <FrontPageCard data={issueData} />;
        }
        if (!item) return null;
        if (item.category === 'paris_event') {
            return <ParisTicketCard item={item} dateLabel={dateLabel} />;
        }
        if (item.category === 'fun') {
            return <FunNoteCard item={item} dateLabel={dateLabel} />;
        }
        return <NewsFlashCard item={item} dateLabel={dateLabel} />;
    };

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-900 px-2 py-1 rounded-md hover:bg-stone-100 transition cursor-pointer shrink-0"
                title="生成分享图"
            >
                <Share2 className="w-3.5 h-3.5" />
                <span>分享图</span>
            </button>

            {open && (
                <div
                    className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
                    onClick={() => setOpen(false)}
                >
                    <div
                        className="bg-white rounded-2xl max-w-[520px] w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* 弹窗顶栏 */}
                        <div className="px-4 py-3 border-b border-stone-200 flex items-center justify-between gap-2">
                            <div className="inline-flex rounded-lg border border-stone-200 overflow-hidden text-xs">
                                <button
                                    type="button"
                                    onClick={() => setRatio('auto')}
                                    className={`px-2.5 py-1 cursor-pointer ${
                                        ratio === 'auto' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600'
                                    }`}
                                >
                                    自适应
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setRatio('3:4')}
                                    className={`px-2.5 py-1 cursor-pointer ${
                                        ratio === '3:4' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600'
                                    }`}
                                >
                                    小红书 3:4
                                </button>
                            </div>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={handleDownload}
                                    disabled={exporting}
                                    className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-slate-900 text-white hover:bg-slate-700 disabled:opacity-50 cursor-pointer"
                                >
                                    <Download className="w-3.5 h-3.5" />
                                    {exporting ? '生成中...' : '保存 PNG'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setOpen(false)}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-stone-100 cursor-pointer"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        {/* 卡片预览区（支持小屏滚动） */}
                        <div className="p-5 bg-stone-100 overflow-auto flex justify-center">
                            <div ref={cardRef} className="rounded-xl overflow-hidden shadow-md shrink-0">
                                <ShareFrame
                                    theme={theme}
                                    ratio={ratio}
                                    brandName="Jiawei 的每日早晚报"
                                    qrUrl={qrUrl}
                                    showQr={true}
                                >
                                    {renderCard()}
                                </ShareFrame>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};