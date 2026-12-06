import { BriefingItem, CategoryKey, EventMeta, ParsedBriefing, SourceLink } from '@/types/briefing';

const SECTION_MAP: Array<{ pattern: RegExp; key: CategoryKey }> = [
    { pattern: /^#{1,3}\s*.*科技/, key: 'tech' },
    { pattern: /^#{1,3}\s*.*社会/, key: 'society' },
    { pattern: /^#{1,3}\s*.*趣闻/, key: 'fun' },
    { pattern: /^#{1,3}\s*.*(近期活动|巴黎.*活动)/, key: 'paris_event' },
    // 兼容纯文本复制（没有 ## 的情况）
    { pattern: /^💻\s*科技/, key: 'tech' },
    { pattern: /^🌍\s*社会/, key: 'society' },
    { pattern: /^(?:😄|🎈)\s*趣闻/u, key: 'fun' },
    { pattern: /^(?:🎟️?|📅)\s*(近期活动|巴黎.*活动)/u, key: 'paris_event' },
];

export function parseBriefing(rawText: string): ParsedBriefing {
    // 1. 截断结尾的寒暄（兼容“下一期：”、“*晚安”、“The 12/5 evening brief”等）
    const cleanText = rawText
        .split(/\n\s*(?:下一期[：:]|\*?晚安|The\s+\d+\/\d+\s+(?:morning|evening)\s+brief)/i)[0]
        .trim();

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

        const nonEmpty = bodyBuffer.filter(Boolean);
        if (nonEmpty.length > 0) {
            const lastLine = nonEmpty[nonEmpty.length - 1];
            if (isSourceLine(lastLine)) {
                currentItem.sources = parseSources(lastLine);
                nonEmpty.pop();
            }
        }

        // 处理活动类的 meta 信息
        if (currentItem.category === 'paris_event') {
            if (nonEmpty.length > 0 && nonEmpty[0].includes('📅')) {
                const metaLine = nonEmpty.shift()!;
                currentItem.meta = parseEventMeta(metaLine, currentItem.title);
            } else {
                // 兼容晚报单行格式：提取日期、地点、费用，并从正文中剔除重复项
                let cleanedDesc = nonEmpty.join(' ');
                const combined = `${currentItem.title} ${cleanedDesc}`;

                const dateMatch = cleanedDesc.match(/(?:至\s*)?\d{1,2}\/\d{1,2}(?:[–-]\d{1,2}(?:\/\d{1,2})?)?/);
                const locMatch = cleanedDesc.match(/(\d{1,2}\s*区|Paris Expo[^，。]*|Palais des Congrès[^，。]*|Parc de la Villette[^，。]*|Ground Control[^，。]*)/i);
                const priceMatch = combined.match(/(单日票\s*\d+\s*€|\d+\s*€|免费)/);

                currentItem.meta = {
                    ...currentItem.meta,
                    ...(dateMatch ? { date: dateMatch[0].trim() } : {}),
                    ...(locMatch ? { location: locMatch[0].trim() } : {}),
                    ...(priceMatch ? { price: priceMatch[1].trim() } : {}),
                };

                // 从正文中移除已提取的日期、地点和费用
                if (dateMatch) cleanedDesc = cleanedDesc.replace(dateMatch[0], '');
                if (locMatch) cleanedDesc = cleanedDesc.replace(locMatch[0], '');
                if (priceMatch) cleanedDesc = cleanedDesc.replace(priceMatch[0], '');

                // 清理残留的开头/连续标点（如 "，。"）
                cleanedDesc = cleanedDesc
                    .replace(/^[，,。.\s、；;]+/, '')
                    .replace(/[，,]\s*[，,。]/g, '，')
                    .trim();

                nonEmpty.length = 0;
                if (cleanedDesc) nonEmpty.push(cleanedDesc);
            }
        }

        currentItem.summary = nonEmpty.join('\n').trim();
        result.items.push(currentItem);
        currentItem = null;
        bodyBuffer = [];
    };

    for (const rawLine of lines) {
        // 跳过空行和 Markdown 分割线
        if (!rawLine || /^-{3,}$/.test(rawLine)) continue;

        // 2. 识别板块切换
        const matchedSection = SECTION_MAP.find((s) => s.pattern.test(rawLine));
        if (matchedSection) {
            flushCurrentItem();
            mode = matchedSection.key;
            continue;
        }

        // 剥离首尾的 # / * 符号用于辅助判断
        const plainLine = rawLine.replace(/^[#*\s]+|[*]+$/g, '').trim();

        // 3. 识别“今日要点”
        if (/^今日要点$/.test(plainLine)) {
            mode = 'highlights';
            continue;
        }

        // 4. 解析头部信息（跳过“开始生成今晚的晚报。”这类开场白）
        if (mode === 'header') {
            if (plainLine.includes('早报') || plainLine.includes('晚报')) {
                // 忽略“开始生成今晚的晚报。”
                if (plainLine.startsWith('开始生成')) continue;

                result.edition = plainLine.includes('早报') ? 'morning' : 'evening';
                result.title = plainLine.replace(/^(?:📰|🌙|☀️?)\s*/u, '').trim();

                const dateMatch = plainLine.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
                if (dateMatch) {
                    const [, y, m, d] = dateMatch;
                    result.date = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
                }
                const weekdayMatch = plainLine.match(/[（(](周[一二三四五六日天])[）)]/);
                if (weekdayMatch) result.weekday = weekdayMatch[1];
            } else if (/^覆盖[：:]/.test(plainLine)) {
                result.timeWindow = plainLine.replace(/^覆盖[：:]\s*/, '').trim();
            }
            continue;
        }

        // 5. 解析今日要点列表
        if (mode === 'highlights') {
            const cleaned = plainLine.replace(/^(\d+\.|[-*•])\s*/, '').trim();
            if (cleaned) result.highlights.push(cleaned);
            continue;
        }

        // 6. 解析各板块内的条目（兼容 **1. 标题**、1. 标题、以及“长期可去”和丢失 1. 的情况）
        const itemMatch = rawLine.match(/^(?:\*\*)?(\d+)\.\s*(.+)/);
        const longTermMatch = mode === 'paris_event' && rawLine.match(/^(?:\*\*)?(长期可去)(?:\*\*)?[：:]\s*(.+)/);

        if (itemMatch || longTermMatch || !currentItem) {
            if (itemMatch || longTermMatch) flushCurrentItem();

            const rank = itemMatch
                ? parseInt(itemMatch[1], 10)
                : longTermMatch
                    ? result.items.filter((i) => i.category === 'paris_event').length + 1
                    : 1;

            let rest = itemMatch ? itemMatch[2] : longTermMatch ? `${longTermMatch[1]} — ${longTermMatch[2]}` : rawLine;
            let inlineSummary = '';

            // 兼容晚报巴黎活动的单行格式：**1. 标题** — 简介...
            if (mode === 'paris_event' && /\s+[—–]\s+/.test(rest)) {
                const [titlePart, ...descParts] = rest.split(/\s+[—–]\s+/);
                rest = titlePart;
                inlineSummary = descParts.join(' — ').replace(/\*\*/g, '').trim();
            }

            let rawTitle = rest.replace(/\*\*/g, '').trim();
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

            if (inlineSummary) {
                bodyBuffer.push(inlineSummary);
            }
            continue;
        }

        if (currentItem && plainLine === '⭐') {
            currentItem.featured = true;
            continue;
        }

        if (currentItem) {
            bodyBuffer.push(rawLine.replace(/\*\*/g, ''));
        }
    }

    flushCurrentItem();
    return result;
}

/** 判断一行是否为信源行（带 Markdown 链接，或由 · 分隔的短媒体名） */
function isSourceLine(line: string): boolean {
    if (/\[[^\]]+\]\(https?:\/\/[^)]+\)/.test(line)) return true;
    if (line.includes('·') && line.length < 100 && !/[。！？]$/.test(line)) return true;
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

    if (!meta.price && title.includes('免费')) {
        meta.price = '免费';
    }

    return meta;
}