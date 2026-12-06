const API_URL = 'https://ai-briefing-ecru.vercel.app/api/publish';

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.type !== 'PUBLISH_BRIEFING') return;

    fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            secret: msg.secret,
            rawText: msg.rawText,
        }),
    })
        .then(async (res) => {
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
            sendResponse({ ok: true, url: `https://ai-briefing-ecru.vercel.app${json.url}` });
        })
        .catch((err) => {
            sendResponse({ ok: false, error: err.message });
        });

    return true; // 保持异步消息通道开启
});