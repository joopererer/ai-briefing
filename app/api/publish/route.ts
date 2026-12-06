import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { parseBriefing } from '@/lib/parseBriefing';
import { ParsedBriefing } from '@/types/briefing';

export async function POST(req: Request) {
    try {
        const body: {
            secret: string;
            data?: ParsedBriefing;
            rawText?: string;
        } = await req.json();

        if (!process.env.PUBLISH_SECRET || body.secret !== process.env.PUBLISH_SECRET) {
            return NextResponse.json({ error: '发布口令错误' }, { status: 401 });
        }

        // 如果传的是 rawText（来自插件/Webhook），直接在服务端解析
        const data = body.data ?? (body.rawText ? parseBriefing(body.rawText) : null);

        if (!data?.date || !data?.items?.length) {
            return NextResponse.json({ error: '未解析出有效日期或资讯条目' }, { status: 400 });
        }

        const supabaseAdmin = getSupabaseAdmin();
        const slug = `${data.date}-${data.edition}`;

        // 1. Upsert 期数记录
        const { data: issue, error: issueError } = await supabaseAdmin
            .from('issues')
            .upsert(
                {
                    slug,
                    edition: data.edition,
                    title: data.title,
                    date: data.date,
                    weekday: data.weekday,
                    time_window: data.timeWindow,
                    highlights: data.highlights,
                },
                { onConflict: 'slug' }
            )
            .select('id, slug')
            .single();

        if (issueError || !issue) {
            return NextResponse.json({ error: issueError?.message || '写入期数失败' }, { status: 500 });
        }

        // 2. 先清空旧条目，再批量插入最新条目
        await supabaseAdmin.from('items').delete().eq('issue_id', issue.id);

        const rows = data.items.map((item) => ({
            issue_id: issue.id,
            category: item.category,
            rank: item.rank,
            title: item.title,
            featured: item.featured,
            meta: item.meta ?? null,
            summary: item.summary,
            sources: item.sources,
        }));

        const { error: itemsError } = await supabaseAdmin.from('items').insert(rows);
        if (itemsError) {
            return NextResponse.json({ error: itemsError.message }, { status: 500 });
        }

        return NextResponse.json({ slug: issue.slug, url: `/issue/${issue.slug}` });
    } catch (err) {
        return NextResponse.json(
            { error: err instanceof Error ? err.message : '服务器内部错误' },
            { status: 500 }
        );
    }
}