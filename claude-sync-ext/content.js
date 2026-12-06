(() => {
    if (document.getElementById('ai-briefing-sync-btn')) return;

    const btn = document.createElement('button');
    btn.id = 'ai-briefing-sync-btn';
    btn.textContent = '⚡ 同步到早晚报';
    Object.assign(btn.style, {
        position: 'fixed',
        right: '20px',
        bottom: '20px',
        zIndex: '99999',
        padding: '10px 16px',
        borderRadius: '999px',
        border: 'none',
        background: '#111827',
        color: '#FFFFFF',
        fontSize: '13px',
        fontWeight: '600',
        cursor: 'pointer',
        boxShadow: '0 4px 14px rgba(0,0,0,0.25)',
        transition: 'opacity 0.2s',
    });

    btn.addEventListener('click', async () => {
        // 1. 首次设置口令后直接返回，避免 window.prompt 抢走页面焦点
        let { publishSecret } = await chrome.storage.local.get('publishSecret');
        if (!publishSecret) {
            publishSecret = window.prompt('请输入你的早晚报发布口令 (PUBLISH_SECRET)：');
            if (!publishSecret) return;
            await chrome.storage.local.set({ publishSecret });
            alert('口令已保存！请再次点击右下角“⚡ 同步到早晚报”开始同步。');
            return;
        }

        btn.disabled = true;
        btn.textContent = '⏳ 获取内容中...';

        try {
            let rawText = '';

            // 2. 优先触发 Claude 原生复制按钮（保留完整 Markdown 和超链接）
            const copyButtons = document.querySelectorAll('button[data-testid="action-bar-copy"]');
            if (copyButtons.length > 0) {
                copyButtons[copyButtons.length - 1].click();
                await new Promise((r) => setTimeout(r, 250));
            }

            try {
                window.focus();
                rawText = await navigator.clipboard.readText();
            } catch {
                // 兜底：如果页面仍未聚焦（例如开着 DevTools），直接读取最后一条消息的文本
                const messages = document.querySelectorAll('.font-claude-response, [data-testid="chat-message-text"]');
                if (messages.length > 0) {
                    rawText = messages[messages.length - 1].innerText;
                }
            }

            if (!rawText || (!rawText.includes('早报') && !rawText.includes('晚报'))) {
                throw new Error('未检测到早晚报内容，请先点一下该条消息底部的“复制”按钮，关闭开发者工具后再试');
            }

            btn.textContent = '🚀 正在发布...';

            // 3. 发送给 background.js 提交到 Vercel API
            const res = await chrome.runtime.sendMessage({
                type: 'PUBLISH_BRIEFING',
                secret: publishSecret,
                rawText,
            });

            if (!res?.ok) {
                if (res?.error?.includes('口令')) {
                    await chrome.storage.local.remove('publishSecret');
                }
                throw new Error(res?.error || '发布失败');
            }

            btn.textContent = '✅ 已同步！';
            window.open(res.url, '_blank');
            setTimeout(() => {
                btn.textContent = '⚡ 同步到早晚报';
            }, 2500);
        } catch (err) {
            alert(`同步失败：${err.message}`);
            btn.textContent = '⚡ 同步到早晚报';
        } finally {
            btn.disabled = false;
        }
    });

    // 右键可修改口令
    btn.addEventListener('contextmenu', async (e) => {
        e.preventDefault();
        const next = window.prompt('重新设置发布口令 (PUBLISH_SECRET)：');
        if (next) await chrome.storage.local.set({ publishSecret: next });
    });

    document.body.appendChild(btn);
})();