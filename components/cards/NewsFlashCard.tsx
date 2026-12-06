import React from 'react';
import { Cpu, Globe } from 'lucide-react';
import { BriefingItem } from '@/types/briefing';

interface Props {
    item: BriefingItem;
    dateLabel?: string;
}

export const NewsFlashCard: React.FC<Props> = ({ item, dateLabel }) => {
    const isTech = item.category === 'tech';

    return (
        <div className="w-[400px] bg-[#111318] text-slate-100 rounded-2xl overflow-hidden shadow-md border border-slate-800 font-sans select-none">
            {/* 顶部强调色条 */}
            <div className={`h-1.5 w-full ${isTech ? 'bg-indigo-500' : 'bg-rose-500'}`} />

            <div className="p-6">
                {/* 分类与编号 */}
                <div className="flex justify-between items-center mb-3.5">
          <span
              className={`inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.15em] uppercase px-2.5 py-0.5 rounded-md ${
                  isTech
                      ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/30'
                      : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
              }`}
          >
            {isTech ? <Cpu className="w-3.5 h-3.5" /> : <Globe className="w-3.5 h-3.5" />}
              {isTech ? 'TECH · 科技' : 'WORLD · 社会'}
          </span>
                    <span className="text-xs font-mono text-slate-500">
            #{String(item.rank).padStart(2, '0')}
          </span>
                </div>

                {/* 标题 */}
                <h2 className="text-[19px] font-bold leading-snug tracking-tight text-white mb-3.5">
                    {item.title}
                </h2>

                {/* 正文摘要 */}
                <p className="text-[13.5px] leading-relaxed text-slate-300 mb-5">
                    {item.summary}
                </p>

                {/* 底部信源与日期 */}
                <div className="pt-3.5 border-t border-slate-800 flex justify-between items-center text-[11px] text-slate-400">
          <span className="truncate max-w-[240px]">
            {item.sources.map((s) => s.name).join(' · ') || 'News Brief'}
          </span>
                    <span className="font-mono text-slate-500 shrink-0">
            {dateLabel || 'DAILY BRIEF'}
          </span>
                </div>
            </div>
        </div>
    );
};