import { BriefingItem, CategoryKey, EventMeta, ParsedBriefing, SourceLink } from '@/types/briefing';

const SECTION_MAP: Array<{ pattern: RegExp; key: CategoryKey }> = [
    { pattern: /^#*\s*💻\s*科技/, key: 'tech' },
    { pattern: /^#*\s*🌍\s*社会/, key: 'society' },
    { pattern: /^#*\s*😄\s*趣闻/, key: 'fun' },
    { pattern: /^#*\s*🎟️?\s*近期活动/, key: 'paris_event' },
];

export function parseBriefing(rawText: string): ParsedBriefing {
    // 1. 截断“下一期：”之后的 Claude 闲聊内容
    const cleanText = rawText.split(/\n\s*下一期[：:]/)[0].trim();
    const lines = cleanText.split(/\r?\n/).map((l) => l.trim());

    const result: ParsedBriefing = {
        edition: 'unknown',
        title: '',
        date: '',
        weekday: '',
        timeWindow: '',
        highlights: [],
        items: [],
    };

    let mode: 'header' | 'highlights' | CategoryKey = 'header';
    let currentItem: BriefingItem | null = null;
    let bodyBuffer: string[] = [];

    const flushCurrentItem = () => {
        if (!currentItem) return;

        // 从 bodyBuffer 末尾识别来源行
        const nonEmpty = bodyBuffer.filter(Boolean);
        if (nonEmpty.length > 0) {
            const lastLine = nonEmpty[nonEmpty.length - 1];
            if (isSourceLine(lastLine)) {
                currentItem.sources = parseSources(lastLine);
                nonEmpty.pop();
            }
        }

        // 处理活动类的 meta 行（📅 ... ｜ 📍 ...）
        if (currentItem.category === 'paris_event' && nonEmpty.length > 0 && nonEmpty[0].includes('📅')) {
            const metaLine = nonEmpty.shift()!;
            currentItem.meta = parseEventMeta(metaLine, currentItem.title);
        }

        currentItem.summary = nonEmpty.join('\n').trim();
        result.items.push(currentItem);
        currentItem = null;
        bodyBuffer = [];
    };

    for (const line of lines) {
        if (!line) continue;

        // 2. 识别板块切换
        const matchedSection = SECTION_MAP.find((s) => s.pattern.test(line));
        if (matchedSection) {
            flushCurrentItem();
            mode = matchedSection.key;
            continue;
        }

        // 3. 识别“今日要点”
        if (/^#*\s*今日要点/.test(line)) {
            mode = 'highlights';
            continue;
        }

        // 4. 解析头部信息
        if (mode === 'header') {
            if (line.includes('早报') || line.includes('晚报')) {
                result.edition = line.includes('早报') ? 'morning' : 'evening';
                result.title = line.replace(/^#*\s*📰?\s*/, '').trim();

                const dateMatch = line.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
                if (dateMatch) {
                    const [, y, m, d] = dateMatch;
                    result.date = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
                }
                const weekdayMatch = line.match(/[（(](周[一二三四五六日天])[）)]/);
                if (weekdayMatch) result.weekday = weekdayMatch[1];
            } else if (/^覆盖[：:]/.test(line)) {
                result.timeWindow = line.replace(/^覆盖[：:]\s*/, '').trim();
            }
            continue;
        }

// 5. 解析今日要点列表（兼容有/无序号）
        if (mode === 'highlights') {
            const cleaned = line.replace(/^(\d+\.|[-*•])\s*/, '').trim();
            if (cleaned) result.highlights.push(cleaned);
            continue;
        }

        // 6. 解析各板块内的条目（兼容第 1 条丢失 "1." 的情况）
        const itemMatch = line.match(/^(\d+)\.\s*(.+)/);
        if (itemMatch || !currentItem) {
            if (itemMatch) flushCurrentItem();

            const rank = itemMatch ? parseInt(itemMatch[1], 10) : 1;
            let rawTitle = (itemMatch ? itemMatch[2] : line).replace(/\*\*/g, '').trim();
            const featured = rawTitle.includes('⭐');
            rawTitle = rawTitle.replace(/⭐/g, '').trim();

            currentItem = {
                id: `${mode}-${rank}`,
                category: mode,
                rank,
                title: rawTitle,
                featured,
                summary: '',
                sources: [],
            };
            continue;
        }

        // 处理单独掉在下一行的 ⭐
        if (currentItem && line === '⭐') {
            currentItem.featured = true;
            continue;
        }

        if (currentItem) {
            bodyBuffer.push(line);
        }
    }

    flushCurrentItem();
    return result;
}

/** 判断一行是否为信源行（带 Markdown 链接，或由 · 分隔的短媒体名） */
function isSourceLine(line: string): boolean {
    if (/\[[^\]]+\]\(https?:\/\/[^)]+\)/.test(line)) return true;
    if (line.includes('·') && line.length < 100 && !/[。！？]$/.test(line)) return true;
    // 单个媒体名（如 "France 24"、"UPI"、"ICI"、"evous"）
    if (line.length <= 30 && !/[。！？，；]/.test(line)) return true;
    return false;
}

/** 解析信源（兼容 Markdown 链接与纯文本） */
function parseSources(line: string): SourceLink[] {
    const parts = line.split(/\s*·\s*/).filter(Boolean);
    return parts.map((part) => {
        const mdMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
        if (mdMatch) {
            return { name: mdMatch[1].trim(), url: mdMatch[2].trim() };
        }
        return { name: part.trim() };
    });
}

/** 解析巴黎活动的 meta 信息（时间 / 地点 / 费用） */
function parseEventMeta(metaLine: string, title: string): EventMeta {
    const meta: EventMeta = {};
    const segments = metaLine.split(/\s*[｜|]\s*/);

    for (const seg of segments) {
        if (seg.includes('📅')) {
            meta.date = seg.replace(/📅\s*/, '').trim();
        } else if (seg.includes('📍')) {
            meta.location = seg.replace(/📍\s*/, '').trim();
        } else if (seg.includes('🎫') || /€|免费|票/.test(seg)) {
            meta.price = seg.replace(/🎫\s*/, '').trim();
        }
    }

    // 如果 meta 栏没写费用，但标题里写了“免费”，自动补上
    if (!meta.price && title.includes('免费')) {
        meta.price = '免费';
    }

    return meta;
}