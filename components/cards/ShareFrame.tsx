import React from 'react';
import { QRCodeSVG } from 'qrcode.react';

export type FrameTheme = 'paper' | 'slate' | 'dark' | 'warm';
export type FrameRatio = 'auto' | '3:4';

interface Props {
    theme: FrameTheme;
    ratio: FrameRatio;
    brandName: string;
    qrUrl: string;
    showQr: boolean;
    children: React.ReactNode;
}

const THEME_STYLES: Record<FrameTheme, { bg: string; text: string; sub: string; qrBg: string; qrFg: string }> = {
    paper: {
        bg: 'bg-[#EDE8DF]',
        text: 'text-[#1A1A1A]',
        sub: 'text-[#666666]',
        qrBg: '#FFFFFF',
        qrFg: '#1A1A1A',
    },
    slate: {
        bg: 'bg-gradient-to-br from-slate-200 to-slate-300',
        text: 'text-slate-900',
        sub: 'text-slate-600',
        qrBg: '#FFFFFF',
        qrFg: '#0F172A',
    },
    dark: {
        bg: 'bg-gradient-to-br from-[#0B0D12] to-[#1A1F2C]',
        text: 'text-slate-100',
        sub: 'text-slate-400',
        qrBg: '#FFFFFF',
        qrFg: '#0B0D12',
    },
    warm: {
        bg: 'bg-gradient-to-br from-amber-100 to-orange-100',
        text: 'text-stone-900',
        sub: 'text-stone-600',
        qrBg: '#FFFFFF',
        qrFg: '#292524',
    },
};

export const ShareFrame: React.FC<Props> = ({
                                                theme,
                                                ratio,
                                                brandName,
                                                qrUrl,
                                                showQr,
                                                children,
                                            }) => {
    const style = THEME_STYLES[theme];

    return (
        <div
            className={`w-[460px] p-5 flex flex-col justify-between transition-all ${style.bg} ${
                ratio === '3:4' ? 'min-h-[613px]' : ''
            }`}
        >
            {/* 居中放置原始卡片 */}
            <div className="flex-1 flex items-center justify-center">
                {children}
            </div>

            {/* 底部品牌与二维码水印栏 */}
            {showQr && (
                <div className="mt-4 pt-3.5 border-t border-black/10 flex items-center justify-between gap-4 px-1">
                    <div className="min-w-0">
                        <p className={`text-xs font-bold tracking-wide truncate ${style.text}`}>
                            {brandName || 'AI 每日早晚报'}
                        </p>
                        <p className={`text-[11px] mt-0.5 ${style.sub}`}>
                            扫码订阅 · 每日早晚两期自动更新
                        </p>
                    </div>
                    {qrUrl.trim() && (
                        <div className="p-1.5 bg-white rounded-lg shadow-sm shrink-0">
                            <QRCodeSVG
                                value={qrUrl.trim()}
                                size={44}
                                bgColor={style.qrBg}
                                fgColor={style.qrFg}
                                level="M"
                            />
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};