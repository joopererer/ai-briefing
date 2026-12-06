import React from 'react';
import { Calendar, MapPin, Star, Ticket } from 'lucide-react';
import { BriefingItem } from '@/types/briefing';

interface Props {
    item: BriefingItem;
    dateLabel?: string;
}

export const ParisTicketCard: React.FC<Props> = ({ item, dateLabel }) => {
    const isFree = item.meta?.price?.includes('免费');

    return (
        <div className="w-[400px] bg-white rounded-2xl overflow-hidden shadow-md border border-slate-200 font-sans select-none">
            {/* 上半部分：主视觉与核心信息 */}
            <div className="p-6 bg-gradient-to-br from-slate-900 to-slate-800 text-white relative">
                <div className="flex justify-between items-center mb-3">
          <span className="text-[11px] tracking-[0.18em] uppercase text-amber-300 font-semibold flex items-center gap-1">
            <Ticket className="w-3.5 h-3.5" /> PARIS EVENT
          </span>
                    <div className="flex items-center gap-1.5">
                        {item.featured && (
                            <span className="inline-flex items-center gap-0.5 text-[11px] bg-amber-400/20 text-amber-300 border border-amber-400/40 px-2 py-0.5 rounded-full font-medium">
                <Star className="w-3 h-3 fill-amber-300" /> 精选
              </span>
                        )}
                        {item.meta?.price && (
                            <span
                                className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold ${
                                    isFree
                                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                                        : 'bg-white/15 text-white'
                                }`}
                            >
                {item.meta.price}
              </span>
                        )}
                    </div>
                </div>

                <h2 className="text-xl font-bold leading-snug tracking-tight mb-4">
                    {item.title}
                </h2>

                {/* 时间与地点栏（仅一层容器，有数据时才渲染） */}
                {(item.meta?.date || item.meta?.location) && (
                    <div className="space-y-2 text-xs text-slate-300 bg-white/5 rounded-xl p-3 border border-white/10">
                        {item.meta?.date && (
                            <div className="flex items-start gap-2">
                                <Calendar className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
                                <span>{item.meta.date}</span>
                            </div>
                        )}
                        {item.meta?.location && (
                            <div className="flex items-start gap-2">
                                <MapPin className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
                                <span>{item.meta.location}</span>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* 票根虚线撕口 */}
            <div className="relative flex items-center bg-white">
                <div className="w-4 h-4 rounded-full bg-slate-100 -ml-2 border-r border-slate-200" />
                <div className="flex-1 border-t-2 border-dashed border-slate-200 mx-1" />
                <div className="w-4 h-4 rounded-full bg-slate-100 -mr-2 border-l border-slate-200" />
            </div>

            {/* 下半部分：简介与信源 */}
            <div className="p-6 pt-4 bg-white">
                {item.summary && (
                    <p className="text-[13.5px] leading-relaxed text-slate-600 mb-4">
                        {item.summary}
                    </p>
                )}
                <div className="flex justify-between items-center text-[11px] text-slate-400 pt-2 border-t border-slate-100">
          <span>
            来源：{item.sources.map((s) => s.name).join(' · ') || 'Paris Local'}
          </span>
                    <span className="font-mono">{dateLabel || 'PARIS GUIDE'}</span>
                </div>
            </div>
        </div>
    );
};