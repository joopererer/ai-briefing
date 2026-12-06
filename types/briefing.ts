export type CategoryKey = 'tech' | 'society' | 'fun' | 'paris_event';

export interface SourceLink {
    name: string;
    url?: string; // 兼容纯文本复制时没有 URL 的情况
}

export interface EventMeta {
    date?: string;
    location?: string;
    price?: string;
}

export interface BriefingItem {
    id: string;              // 用于前端渲染和单条生图定位，如 "paris_event-1"
    category: CategoryKey;
    rank: number;
    title: string;
    featured: boolean;       // 是否带 ⭐
    meta?: EventMeta;        // 仅 paris_event 板块提取
    summary: string;
    sources: SourceLink[];
}

export interface ParsedBriefing {
    edition: 'morning' | 'evening' | 'unknown';
    title: string;           // 如 "早报 · 2026年12月5日（周六）"
    date: string;            // 标准化为 "2026-12-05"
    weekday: string;         // 如 "周六"
    timeWindow: string;      // 如 "12月4日 22:30 – 12月5日 08:30（巴黎时间）"
    highlights: string[];    // 今日要点（3 条以内）
    items: BriefingItem[];
}