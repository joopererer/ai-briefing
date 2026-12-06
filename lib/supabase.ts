import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

// 公开读取用
export const supabase = createClient(supabaseUrl, supabasePublishableKey);

// 仅在服务端 API Route 写入时使用（绕过 RLS）
export function getSupabaseAdmin() {
    const secretKey = process.env.SUPABASE_SECRET_KEY!;
    return createClient(supabaseUrl, secretKey);
}