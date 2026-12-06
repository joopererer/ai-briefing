import React from 'react';
import { Sparkles } from 'lucide-react';
import { BriefingItem } from '@/types/briefing';

interface Props {
    item: BriefingItem;
    dateLabel?: string;
}

export const FunNoteCard: React.FC<Props> = ({ item, dateLabel }) => {
    return (
        <div className="w-[400px] bg-[#FFFDF7] text-stone-800 rounded-2xl p-6 shadow-sm border border-amber-200/80 font-sans select-none relative overflow-hidden">
            {/* 装饰性大引号 */}
            <span className="absolute -top-3 right-4 text-[96px] font-serif text-amber-200/60 leading-none pointer-events-none">
        &rdquo;
      </span>

            {/* 顶部标签 */}
            <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.16em] uppercase text-amber-700 mb-3 relative z-10">
                <Sparkles className="w-3.5 h-3.5" />
                FUN FACT · 今日趣闻
            </div>

            {/* 标题 */}
            <h2 className="text-lg font-bold leading-snug text-stone-900 mb-3 relative z-10">
                {item.title}
            </h2>

            {/* 正文 */}
            <p className="text-[14px] leading-relaxed text-stone-600 mb-5 relative z-10">
                {item.summary}
            </p>

            {/* 底部信源 */}
            <div className="pt-3 border-t border-amber-200/60 flex justify-between items-center text-[11px] text-stone-400">
                <span>via {item.sources.map((s) => s.name).join(' · ') || 'Daily Fun'}</span>
                <span className="font-mono">{dateLabel || 'TODAY'}</span>
            </div>
        </div>
    );
};