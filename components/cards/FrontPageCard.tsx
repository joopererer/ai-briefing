import React from 'react';
import { ParsedBriefing } from '@/types/briefing';

interface Props {
    data: ParsedBriefing;
}

export const FrontPageCard: React.FC<Props> = ({ data }) => {
    const editionLabel = data.edition === 'morning' ? 'MORNING EDITION · 早报' : 'EVENING EDITION · 晚报';

    return (
        <div className="w-[420px] bg-[#FAF8F5] text-[#1A1A1A] p-7 border border-[#E5E0D8] shadow-sm font-sans select-none">
            {/* 顶部报头 */}
            <div className="border-b-2 border-[#1A1A1A] pb-3 mb-5 flex justify-between items-end">
                <div>
                    <p className="text-[11px] tracking-[0.2em] font-semibold text-[#666] uppercase">
                        {editionLabel}
                    </p>
                    <h1 className="text-2xl font-serif font-bold tracking-tight mt-1">
                        {data.date || '每日精选'} <span className="text-base font-normal text-[#555]">{data.weekday}</span>
                    </h1>
                </div>
                <span className="text-xs font-mono bg-[#1A1A1A] text-[#FAF8F5] px-2 py-0.5">
          PARIS
        </span>
            </div>

            {/* 今日要点 */}
            <div className="mb-6">
                <div className="text-xs font-bold tracking-widest text-[#8B4513] uppercase mb-3">
                    TODAY&apos;S HIGHLIGHTS · 今日要点
                </div>
                <div className="space-y-3.5">
                    {data.highlights.map((hl, idx) => (
                        <div key={idx} className="flex gap-3 items-start">
              <span className="font-serif text-lg font-bold text-[#8B4513] leading-none mt-0.5">
                0{idx + 1}
              </span>
                            <p className="text-[14px] leading-relaxed text-[#262626] font-medium">
                                {hl}
                            </p>
                        </div>
                    ))}
                </div>
            </div>

            {/* 底部元信息与水印 */}
            <div className="border-t border-[#E5E0D8] pt-3.5 flex justify-between items-center text-[11px] text-[#777]">
                <span>覆盖：{data.timeWindow || '最近 12 小时'}</span>
                <span className="font-mono font-semibold text-[#1A1A1A]">AI 每日策展</span>
            </div>
        </div>
    );
};