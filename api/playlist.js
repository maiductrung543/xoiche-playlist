const TARGET_URL = "https://xoiche.live";
const FETCH_TIMEOUT_MS = 8500;
const RETRY_TIMEOUT_MS = 4000;
const MAX_RETRIES = 1;
const STALE_FALLBACK_MAX_AGE_MS = 20 * 60 * 1000; // 20 phút

const DEFAULT_GROUP_TITLE = "Xôi Chè TV";
const DEFAULT_LOGO = "https://cdn-icons-png.flaticon.com/512/8112/8112602.png";
const PROXY_USER_AGENT =
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
const PROXY_REFERER = "https://xoiche.live/";
const PROXY_ORIGIN = "https://xoiche.live";

// Cache tạm cho segment/key/variant trong RAM (giảm RTT khi chuyển kênh/tua)
const SEGMENT_CACHE_TTL_MS = 12 * 1000;
const SEGMENT_CACHE_MAX_ITEMS = 80;
const segmentCache = new Map();

// Cache siêu ngắn cho playlist .m3u8 (giảm trễ so với no-store hoàn toàn)
const M3U8_CACHE_TTL_MS = 1500;
const M3U8_CACHE_MAX_ITEMS = 40;
const m3u8Cache = new Map();

// Host có thể thử chạy thẳng nếu không bị chặn (hiện mặc định proxy hết để an toàn trên iOS)
const DIRECT_ALLOW_HOSTS = new Set([]);

const BLV_STREAM_MAP = {
    "KaKa": "https://luong.phaohoa.live/live/phaohoa7/index.m3u8",
    "Tiểu Mây": "https://luong.phaohoa.live/live/phaohoa9/index.m3u8",
    "Văn Minh": "https://luong.phaohoa.live/live/phaohoa3/index.m3u8",
    "Người Kiến": "https://luong.phaohoa.live/live/phaohoa1/index.m3u8",
    "Famy": "https://luong.phaohoa.live/live/phaohoa6/index.m3u8",
    "Pháo Thủ": "https://luong.phaohoa.live/live/phaohoa4/index.m3u8",
    "Pháo": "https://luong.phaohoa.live/live/phaohoa4/index.m3u8",
    "Chim Nhỏ": "https://luong.phaohoa.live/live/phaohoa5/index.m3u8",
    "Văn Tài": "https://live.xoiche.tv/hls/vantai/index.m3u8",
    "Lee Sin": "https://luong.phaohoa.live/live/phaohoa10/index.m3u8",
    "Gà Rừng": "https://livecdn.cdnfastter.xyz/live/livehub4/index.m3u8",
    "Gà": "https://livecdn.cdnfastter.xyz/live/livehub4/index.m3u8",
    "Enzo": "https://luong.phaohoa.live/live/phaohoa2/index.m3u8",
    "Khô Cá": "https://livecdn321.cdnfastter.xyz/live/live_062e5de010/index.m3u8",
    "Khô Cóc": "https://livecdn321.cdnfastter.xyz/live/live_22ba35ebaa/index.m3u8",
    "Xôi Gấc": "https://livecdn321.cdnfastter.xyz/live/live_5e3f2549e4/index.m3u8",
    "Tam Mao": "https://livecdn321.cdnfastter.xyz/live/live_65629930db/index.m3u8",
    "Khô Cay": "https://livecdn321.cdnfastter.xyz/live/live_753c90457f/index.m3u8",
    "Xôi Bắp": "https://livecdn321.cdnfastter.xyz/live/live_9f71176d0e/index.m3u8",
    "Tày": "https://live.khoga.space/live/livehub10/index.m3u8",
    "Khô Mật": "https://livecdn321.cdnfastter.xyz/live/live_b30ba5315c/index.m3u8",
    "Khô Chè": "https://livecdn321.cdnfastter.xyz/live/live_a7657aeb05/index.m3u8",
    "Khô Bò": "https://livecdn321.cdnfastter.xyz/live/live_f3d9c6a005/index.m3u8",
    "Lương Khô": "https://livecdn321.cdnfastter.xyz/live/live_f64016ed85/index.m3u8",
    "Xôi Xoài": "https://livecdn321.cdnfastter.xyz/live/live_09982ecf49/index.m3u8"
};

const BLV_ALIAS_NORMALIZE = {
    "Gà": "Gà Rừng",
    "Pháo": "Pháo Thủ"
};

const KNOWN_LEAGUES = [
    "SAFF CHAMPIONSHIP", "SAFF CUP", "SAFF",
    "FRIENDLIES", "CLUB FRIENDLIES", "FRIENDLY",
    "LIGA DE EXPANSION MX", "DE EXPANSION MX", "EXPANSION MX", "EXPANSION",
    "J-LEAGUE CUP", "LEAGUE CUP", "J.LEAGUE CUP",
    "COPA", "WOMEN'S", "WOMEN",
    "A-LEAGUE MEN", "A-LEAGUE", "EFELER LIGI THỔ NHĨ KỲ NAM", "EFELER LIGI",
    "BA LAN NAM", "BA LAN NỮ", "BA LAN", "PLUSLIGA",
    "AFC CHALLENGE LEAGUE", "CHALLENGE LEAGUE", "PRIMERA A", "LIGA 1", "LIGA 2",
    "SAUDI LEAGUE", "SAUDI PRO LEAGUE", "LIGA IU", "LIGA I", "LIGA II", "LIGA MX", "LIGA",
    "AFRICA CUP OF NATIONS QUALIFICATION", "AFRICA CUP OF NATIONS QUALIFIERS", "AFRICA CUP OF NATIONS",
    "AFCON QUALIFICATION", "AFCON QUALIFIERS", "AFCON", "WORLD CUP QUALIFICATION", "WORLD CUP QUALIFIERS",
    "WC QUALIFICATION", "WC QUALIFIERS", "UEFA EURO QUALIFICATION", "EURO QUALIFICATION",
    "UEFA NATIONS LEAGUE", "NATIONS LEAGUE", "SULTANLAR LIGI NỮ", "SULTANLAR LIGI",
    "SV.LEAGUE NHẬT BẢN", "SV.LEAGUE", "SERIE A1 Ý", "SERIE A1", "TAURON LIGA BA LAN NỮ", "TAURON LIGA",
    "ELITESERIEN", "INDIAN SUPER LEAGUE", "SUPER LEAGUE", "ACL ELITE", "ELITE", "UEFA", "AFC",
    "CÚP VÙNG VỊNH", "CUP VÙNG VỊNH", "GULF CUP", "CÚP QUỐC GIA", "CUP QUỐC GIA", "NATIONAL CUP",
    "ASIAD WOMEN", "ASIAD U23", "ASIAD", "ASIAN GAMES", "FF ASEAN CUP", "ASEAN CUP", "AFF CUP",
    "GIAO HỮU QT", "GIAO HỮU QUỐC TẾ", "GIAO HỮU CLB", "GIAO HỮU",
    "V-LEAGUE 1", "V-LEAGUE 2", "V-LEAGUE", "V.LEAGUE 1", "V.LEAGUE 2", "V.LEAGUE",
    "PREMIER LEAGUE", "NGOẠI HẠNG ANH", "LA LIGA 2", "LA LIGA", "SERIE B", "SERIE A",
    "BUNDESLIGA 2", "BUNDESLIGA", "LIGUE 2", "LIGUE 1", "CHAMPIONS LEAGUE", "CÚP C1",
    "EUROPA LEAGUE", "CÚP C2", "CONFERENCE LEAGUE", "CÚP C3", "CÚP C4", "AFC CHAMPIONS LEAGUE",
    "AFC CUP", "FA CUP", "CARABAO CUP", "CÚP NHÀ VUA", "COPPA ITALIA", "MLS",
    "WORLD CUP", "FIFA WORLD CUP", "COPPA AMERICA", "EURO", "SIÊU CÚP", "SUPER CUP",
    "CÚP LIÊN ĐOÀN", "CUP LIÊN ĐOÀN", "HẠNG NHẤT ANH", "CHAMPIONSHIP", "J-LEAGUE", "J1 LEAGUE",
    "K-LEAGUE", "THAI LEAGUE", "EREDIVISIE", "PRIMEIRA LIGA", "SPA D1", "SPA D2", "SPA D3",
    "ENG PR", "ENG CH", "ENG D1", "ENG D2", "ITA A", "ITA B", "GER 1", "GER 2", "FRA 1", "FRA 2"
];

const TEAM_ALIAS_MAP = {
    "mân đàn": "Manchester Utd",
    "man đỏ": "Manchester Utd"
};

const GARBAGE_WORDS = [
    "Nghỉ giữa hiệp", "Nghỉ giữa trận", "Đang diễn ra", "Đang đá",
    "Hiệp 1", "Hiệp 2", "HT", "FT", "CƯỢC", "FB88", "8Xbet", "SV368",
    "Nhà đài", "Tất cả", "Trận hot", "BLV"
];

const REQUEST_HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
    'Accept-Language': 'vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7',
    'Accept-Encoding': 'gzip, deflate, br',
    'Referer': 'https://xoiche.live/',
    'Sec-Ch-Ua': '"Chromium";v="124", "Google Chrome";v="124", "Not-A.Brand";v="99"',
    'Sec-Ch-Ua-Mobile': '?0',
    'Sec-Ch-Ua-Platform': '"Windows"',
    'Sec-Fetch-Dest': 'document',
    'Sec-Fetch-Mode': 'navigate',
    'Sec-Fetch-Site': 'same-origin',
    'Sec-Fetch-User': '?1',
    'Upgrade-Insecure-Request': '1'
};

// Cache tạm trong bộ nhớ instance để dự phòng khi trang đích phản hồi chậm hoặc lỗi
let lastGoodM3U = null;
let lastGoodAt = 0;

// Tiền biên dịch regex & sắp xếp một lần duy nhất ở cấp module
const SORTED_LEAGUES = Array.from(new Set(KNOWN_LEAGUES)).sort((a, b) => b.length - a.length);
const LEAGUE_PREFIX_REGEXES = SORTED_LEAGUES.map(lg => ({
    lg,
    regex: new RegExp(`^\\s*${escapeRegExp(lg)}\\s*`, "gi")
}));
const LEAGUE_ANYWHERE_REGEXES = SORTED_LEAGUES.map(lg => ({
    lg,
    regex: new RegExp(escapeRegExp(lg), "gi")
}));

const SORTED_BLVS = Object.keys(BLV_STREAM_MAP).sort((a, b) => b.length - a.length);
const BLV_DETECT_REGEXES = SORTED_BLVS.map(blv => ({
    blv,
    regex: new RegExp(`(^|\\s)(${escapeRegExp(blv)})(?=$|\\s|[.,!?])`, "gi")
}));
const BLV_STRIP_REGEXES = SORTED_BLVS.map(blv => ({
    blv,
    regex: new RegExp(`(^|\\s)(?:BLV\\s*)?(${escapeRegExp(blv)})(?=$|\\s|[.,!?])`, "gi")
}));

const GARBAGE_REGEXES = GARBAGE_WORDS.map(word => new RegExp(`(^|\\s)${escapeRegExp(word)}(\\s|$)`, "ig"));
const EMOJI_REGEX = /[\u{1F300}-\u{1F5FF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F900}-\u{1F9FF}\u{1FA70}-\u{1FAFF}]/gu;

function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function setBoundedCache(cacheMap, key, value, maxItems) {
    if (cacheMap.has(key)) {
        cacheMap.delete(key);
    }
    cacheMap.set(key, value);
    if (cacheMap.size > maxItems) {
        const oldestKey = cacheMap.keys().next().value;
        cacheMap.delete(oldestKey);
    }
}

function getCacheEntry(cacheMap, key, ttlMs) {
    const entry = cacheMap.get(key);
    if (!entry) return null;
    if ((Date.now() - entry.at) > ttlMs) {
        cacheMap.delete(key);
        return null;
    }
    return entry;
}

function getProxyEndpointBase(req) {
    const proto = (req.headers['x-forwarded-proto'] || 'https').split(',')[0].trim();
    const host = (req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
    const rawPath = (req.url || '/').split('?')[0] || '/';
    return `${proto}://${host}${rawPath}`;
}

function buildProxiedUrl(proxyBase, targetStreamUrl) {
    return `${proxyBase}?proxy=1&url=${encodeURIComponent(targetStreamUrl)}`;
}

function shouldProxyStream(streamUrl) {
    try {
        const parsed = new URL(streamUrl);
        if (DIRECT_ALLOW_HOSTS.has(parsed.hostname)) return false;
    } catch (_) {
        // Bỏ qua nếu URL không hợp lệ
    }
    return true;
}

function rewriteM3U8Playlist(playlistText, baseUrl, proxyBase) {
    const lines = playlistText.split(/\r?\n/);
    return lines.map(line => {
        const trimmed = line.trim();
        if (!trimmed) return line;

        if (trimmed.startsWith('#')) {
            return line.replace(/URI="([^"]+)"/gi, (_, uri) => {
                try {
                    const absolute = new URL(uri, baseUrl).href;
                    return `URI="${buildProxiedUrl(proxyBase, absolute)}"`;
                } catch (_) {
                    return `URI="${uri}"`;
                }
            });
        }

        try {
            const absolute = new URL(trimmed, baseUrl).href;
            return buildProxiedUrl(proxyBase, absolute);
        } catch (_) {
            return line;
        }
    }).join('\n');
}

async function handleStreamProxy(req, res, targetUrl) {
    if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) {
        res.statusCode = 400;
        return res.end('Invalid proxy target URL');
    }

    const proxyBase = getProxyEndpointBase(req);
    const isLikelyM3U8 = targetUrl.toLowerCase().includes('.m3u8');

    // Kiểm tra cache ngắn cho .m3u8
    if (isLikelyM3U8) {
        const cachedM3U8 = getCacheEntry(m3u8Cache, targetUrl, M3U8_CACHE_TTL_MS);
        if (cachedM3U8) {
            res.setHeader('Content-Type', 'application/vnd.apple.mpegurl; charset=utf-8');
            res.setHeader('Cache-Control', 'public, max-age=1, s-maxage=1, stale-while-revalidate=2');
            res.setHeader('X-Proxy-Cache', 'HIT-M3U8');
            return res.end(cachedM3U8.rewritten);
        }
    } else {
        // Kiểm tra cache cho segment / key
        const cachedSeg = getCacheEntry(segmentCache, targetUrl, SEGMENT_CACHE_TTL_MS);
        if (cachedSeg) {
            res.setHeader('Content-Type', cachedSeg.contentType);
            res.setHeader('Cache-Control', 'public, max-age=15, s-maxage=30, stale-while-revalidate=30');
            res.setHeader('X-Proxy-Cache', 'HIT-SEG');
            return res.end(cachedSeg.buffer);
        }
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    try {
        const upstreamRes = await fetch(targetUrl, {
            signal: controller.signal,
            headers: {
                'User-Agent': PROXY_USER_AGENT,
                'Referer': PROXY_REFERER,
                'Origin': PROXY_ORIGIN,
                'Accept': '*/*',
                'Connection': 'keep-alive'
            }
        });

        if (!upstreamRes.ok) {
            res.statusCode = upstreamRes.status;
            return res.end(`Upstream error: ${upstreamRes.status}`);
        }

        const contentType = upstreamRes.headers.get('content-type') || '';
        const isM3U8 =
            isLikelyM3U8 ||
            contentType.includes('mpegurl') ||
            contentType.includes('application/x-mpegurl');

        if (isM3U8) {
            const text = await upstreamRes.text();
            const rewritten = rewriteM3U8Playlist(text, upstreamRes.url || targetUrl, proxyBase);
            setBoundedCache(m3u8Cache, targetUrl, { rewritten, at: Date.now() }, M3U8_CACHE_MAX_ITEMS);
            res.setHeader('Content-Type', 'application/vnd.apple.mpegurl; charset=utf-8');
            res.setHeader('Cache-Control', 'public, max-age=1, s-maxage=1, stale-while-revalidate=2');
            res.setHeader('X-Proxy-Cache', 'MISS-M3U8');
            return res.end(rewritten);
        }

        const arrayBuffer = await upstreamRes.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        const safeContentType = contentType || 'video/MP2T';
        setBoundedCache(
            segmentCache,
            targetUrl,
            { buffer, contentType: safeContentType, at: Date.now() },
            SEGMENT_CACHE_MAX_ITEMS
        );
        res.setHeader('Content-Type', safeContentType);
        res.setHeader('Cache-Control', 'public, max-age=15, s-maxage=30, stale-while-revalidate=30');
        res.setHeader('X-Proxy-Cache', 'MISS-SEG');
        return res.end(buffer);
    } catch (err) {
        console.warn(`[xoiche-proxy] Lỗi proxy ${targetUrl}: ${err && err.message ? err.message : err}`);
        res.statusCode = 502;
        return res.end('Proxy fetch failed');
    } finally {
        clearTimeout(timeoutId);
    }
}

function decodeHTMLEntities(text) {
    if (!text) return "";
    return text
        .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
        .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/&#39;/g, "'")
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>');
}

function ultraClean(str) {
    if (!str) return "";
    return decodeHTMLEntities(str)
        .replace(/^\s*\d+;\s*/g, '')
        .replace(/^[a-z]+;\s*/gi, '')
        .replace(EMOJI_REGEX, ' ')
        .replace(/^[^a-zA-Z0-9À-ỹ]+/g, '')
        .replace(/[^a-zA-Z0-9À-ỹ]+$/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}

function extractCleanTeam(teamStr) {
    if (!teamStr) return "";
    let clean = decodeHTMLEntities(teamStr).replace(/([a-z])([A-Z])/g, '$1 $2');

    let modified;
    do {
        modified = clean;
        for (const item of LEAGUE_PREFIX_REGEXES) {
            item.regex.lastIndex = 0;
            if (item.regex.test(clean)) {
                item.regex.lastIndex = 0;
                clean = clean.replace(item.regex, '');
                break;
            }
        }
    } while (clean !== modified);

    clean = clean
        .replace(/^(cup|saff|friendlies|de|pa|copa|fc|sc)\s+/gi, '')
        .replace(/^[WM]\s+/i, '')
        .replace(/^\d{1,2}[:\-]?\d{0,2}\s*/g, '')
        .replace(/\bBLV\b/gi, '')
        .replace(/^AD\s+/i, '');

    clean = ultraClean(clean);

    const lowerClean = clean.toLowerCase();
    for (const alias in TEAM_ALIAS_MAP) {
        if (lowerClean === alias || lowerClean.includes(alias)) {
            clean = TEAM_ALIAS_MAP[alias];
            break;
        }
    }

    return ultraClean(clean);
}

function normalizeBlvName(name) {
    return BLV_ALIAS_NORMALIZE[name] || name;
}

function extractBlvsFromText(blvInput, stripFromText = "") {
    const foundBlvs = [];
    let updatedText = stripFromText;

    if (blvInput) {
        const cleanInput = String(blvInput).replace(/BLV\s*/gi, '').trim();
        for (const item of BLV_DETECT_REGEXES) {
            item.regex.lastIndex = 0;
            if (item.regex.test(cleanInput)) {
                const stdName = normalizeBlvName(item.blv);
                if (!foundBlvs.includes(stdName)) {
                    foundBlvs.push(stdName);
                }
            }
        }
    }

    if (stripFromText) {
        for (const item of BLV_STRIP_REGEXES) {
            item.regex.lastIndex = 0;
            if (item.regex.test(updatedText)) {
                const stdName = normalizeBlvName(item.blv);
                if (!foundBlvs.includes(stdName)) {
                    foundBlvs.push(stdName);
                }
                item.regex.lastIndex = 0;
                updatedText = updatedText.replace(item.regex, '$1');
            }
        }
    }

    return { foundBlvs, updatedText };
}

function buildFullUrl(href) {
    if (!href) return TARGET_URL;
    if (href.startsWith('http')) return href;
    return href.startsWith('/') ? `${TARGET_URL}${href}` : `${TARGET_URL}/${href}`;
}

function extractMainLogo(html) {
    const logoMatch = html.match(/<img[^>]+src=["']([^"']*logo[^"']*)["'][^>]*>/i);
    if (logoMatch && logoMatch[1] && !logoMatch[1].includes('svg')) {
        return buildFullUrl(logoMatch[1]);
    }
    return DEFAULT_LOGO;
}

function parseNextDataMatches(html, addMatchToDict) {
    const nextDataMatch = html.match(/<script[^>]*id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i);
    if (!nextDataMatch || !nextDataMatch[1]) return;

    try {
        const nextData = JSON.parse(nextDataMatch[1]);

        function findMatchesRecursive(obj) {
            if (!obj || typeof obj !== 'object') return;

            if (obj.home_name && obj.away_name) {
                let blvInput = obj.commentator_name || obj.blv || "";
                if (Array.isArray(blvInput)) {
                    blvInput = blvInput.map(c => (typeof c === 'string' ? c : (c && c.name) || '')).join(" + ");
                }

                const href = obj.slug ? `/tran-dau/${obj.slug}` : (obj.id ? `/tran-dau/${obj.id}` : '/');
                addMatchToDict(
                    href,
                    obj.home_name,
                    obj.away_name,
                    obj.match_time || obj.time,
                    obj.match_date || obj.date,
                    blvInput
                );
            }

            for (const key of Object.keys(obj)) {
                findMatchesRecursive(obj[key]);
            }
        }

        if (nextData && nextData.props && nextData.props.pageProps) {
            findMatchesRecursive(nextData.props.pageProps);
        }
    } catch (_) {
        // Bỏ qua nếu __NEXT_DATA__ không hợp lệ
    }
}

function parseHtmlAnchorMatches(html, addMatchToDict) {
    const blockRegex = /<a\s+[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
    let match;

    while ((match = blockRegex.exec(html)) !== null) {
        const href = match[1];
        const rawText = decodeHTMLEntities(match[2].replace(/<[^>]*>/g, ' '))
            .replace(/\s+/g, ' ')
            .trim();

        const timeMatch = rawText.match(/\b([0-1]?[0-9]|2[0-3]):([0-5][0-9])\b/);
        const dateMatch = rawText.match(/\b(\d{1,2})[/-\s](\d{1,2})\b/);
        const timeStr = timeMatch ? timeMatch[0] : "";
        const dateStr = dateMatch ? `${dateMatch[1]}/${dateMatch[2]}` : "";

        let text = rawText;
        if (timeStr) text = text.replace(timeStr, ' ');
        if (dateMatch) text = text.replace(dateMatch[0], ' ');

        text = text
            .replace(/\b\d{1,2}\s*[:\-]\s*\d{1,2}\b/g, ' VS ')
            .replace(/\s+-\s+/g, ' VS ')
            .replace(/\bvs\b/gi, ' VS ')
            .replace(/\b\d{1,3}(\+\d+)?'/g, ' ')
            .replace(/Trực tiếp|Trực Tiếp|Đang đá|Đang live|\bLIVE\b|Sắp diễn ra/ig, ' ');

        if (!text.includes("VS")) continue;

        let textModified;
        do {
            textModified = text;
            for (const item of LEAGUE_ANYWHERE_REGEXES) {
                item.regex.lastIndex = 0;
                if (item.regex.test(text)) {
                    item.regex.lastIndex = 0;
                    text = text.replace(item.regex, ' ');
                    break;
                }
            }
        } while (text !== textModified);

        const blvResult = extractBlvsFromText("", text);
        text = blvResult.updatedText;

        for (const gRegex of GARBAGE_REGEXES) {
            gRegex.lastIndex = 0;
            text = text.replace(gRegex, ' ');
        }

        const parts = text.split('VS').map(p => ultraClean(p)).filter(Boolean);
        if (parts.length >= 2) {
            addMatchToDict(href, parts[0], parts[1], timeStr, dateStr, blvResult.foundBlvs.join(" + "));
        }
    }
}

async function fetchWithTimeout(url, timeoutMs) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    try {
        return await fetch(url, {
            signal: controller.signal,
            headers: REQUEST_HEADERS
        });
    } finally {
        clearTimeout(timeoutId);
    }
}

async function fetchTargetHtmlWithRetry() {
    let lastError = null;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        const timeoutMs = attempt === 0 ? FETCH_TIMEOUT_MS : RETRY_TIMEOUT_MS;
        const startedAt = Date.now();
        try {
            const response = await fetchWithTimeout(TARGET_URL, timeoutMs);
            const elapsedMs = Date.now() - startedAt;

            if (!response.ok) {
                console.warn(`[xoiche] HTTP ${response.status} sau ${elapsedMs}ms (lần ${attempt + 1})`);
                if (response.status >= 500 && attempt < MAX_RETRIES) {
                    continue;
                }
                return { ok: false, reason: `HTTP_${response.status}`, html: null };
            }

            const html = await response.text();
            return { ok: true, reason: "OK", html };
        } catch (err) {
            const elapsedMs = Date.now() - startedAt;
            lastError = err;
            const reason = err && err.name === "AbortError" ? "TIMEOUT" : "FETCH_ERROR";
            console.warn(`[xoiche] ${reason} sau ${elapsedMs}ms (lần ${attempt + 1}): ${err && err.message ? err.message : err}`);
        }
    }

    return {
        ok: false,
        reason: lastError && lastError.name === "AbortError" ? "TIMEOUT" : "FETCH_ERROR",
        html: null
    };
}

function getStaleFallbackIfAvailable(res, reason) {
    const now = Date.now();
    if (lastGoodM3U && (now - lastGoodAt) <= STALE_FALLBACK_MAX_AGE_MS) {
        const ageSec = Math.round((now - lastGoodAt) / 1000);
        console.warn(`[xoiche] Dùng cache dự phòng (${ageSec}s) do ${reason}`);
        res.setHeader('Cache-Control', 's-maxage=15, stale-while-revalidate=15');
        res.setHeader('X-Xoiche-Fallback', `stale-${ageSec}s`);
        return lastGoodM3U;
    }
    return null;
}

module.exports = async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    // Xử lý chế độ proxy luồng: ?proxy=1&url=<encoded_url>
    if (req.query && req.query.proxy === '1' && req.query.url) {
        return handleStreamProxy(req, res, String(req.query.url));
    }

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    const proxyBase = getProxyEndpointBase(req);
    const fallbackM3U = `#EXTM3U\n\n#EXTINF:-1 group-title="${DEFAULT_GROUP_TITLE}", Không tìm thấy trận đấu nào hoặc trang đích phản hồi chậm.\nhttp://invalid`;

    try {
        const fetchResult = await fetchTargetHtmlWithRetry();
        if (!fetchResult.ok || !fetchResult.html) {
            const stale = getStaleFallbackIfAvailable(res, fetchResult.reason);
            if (stale) {
                return res.end(stale);
            }
            res.setHeader('Cache-Control', 's-maxage=10, stale-while-revalidate=15');
            return res.end(fallbackM3U);
        }

        const html = fetchResult.html;
        const mainSiteLogo = extractMainLogo(html);
        const matchDict = {};

        function addMatchToDict(href, team1Raw, team2Raw, timeVal, dateVal, blvNameRaw) {
            const team1 = extractCleanTeam(team1Raw);
            const team2 = extractCleanTeam(team2Raw);

            if (!team1 || !team2) return;

            const lowerT1 = team1.toLowerCase();
            const lowerT2 = team2.toLowerCase();
            if (
                lowerT1.includes("xôi chè") || lowerT2.includes("xôi chè") ||
                lowerT1.includes("rights reserved") || lowerT2.includes("rights reserved")
            ) {
                return;
            }

            const timeDisplay = timeVal || "";
            const dateDisplay = dateVal ? dateVal.replace('-', '/') : "";
            let timeDateDisplay = "";

            if (timeDisplay && dateDisplay) timeDateDisplay = `${timeDisplay} - ${dateDisplay}`;
            else if (timeDisplay) timeDateDisplay = timeDisplay;
            else if (dateDisplay) timeDateDisplay = dateDisplay;

            const { foundBlvs } = extractBlvsFromText(blvNameRaw, "");
            const formattedTeams = `${team1} VS ${team2}`;
            const dictKey = `${formattedTeams} - ${timeDateDisplay}`;
            const fullUrl = buildFullUrl(href);

            if (!matchDict[dictKey]) {
                matchDict[dictKey] = {
                    timeDate: timeDateDisplay,
                    teams: formattedTeams,
                    blvs: foundBlvs,
                    fallbackUrl: fullUrl
                };
            } else {
                for (const b of foundBlvs) {
                    if (!matchDict[dictKey].blvs.includes(b)) {
                        matchDict[dictKey].blvs.push(b);
                    }
                }
            }
        }

        parseNextDataMatches(html, addMatchToDict);
        parseHtmlAnchorMatches(html, addMatchToDict);

        const results = [];
        for (const key of Object.keys(matchDict)) {
            const data = matchDict[key];
            const timePrefix = data.timeDate ? `[${data.timeDate}] ` : "";
            const hotPrefix = data.blvs.length >= 4 ? "🔥 " : "";

            if (data.blvs.length > 0) {
                for (const blv of data.blvs) {
                    const rawStreamUrl = BLV_STREAM_MAP[blv] || data.fallbackUrl;
                    const finalUrl = (rawStreamUrl.includes('.m3u8') && shouldProxyStream(rawStreamUrl))
                        ? buildProxiedUrl(proxyBase, rawStreamUrl)
                        : rawStreamUrl;

                    results.push(
                        `#EXTINF:-1 group-title="${DEFAULT_GROUP_TITLE}" tvg-logo="${mainSiteLogo}", ${hotPrefix}${timePrefix}${data.teams} (BLV ${blv})\n${finalUrl}`
                    );
                }
            } else {
                results.push(
                    `#EXTINF:-1 group-title="${DEFAULT_GROUP_TITLE}" tvg-logo="${mainSiteLogo}", ${timePrefix}${data.teams}\n${data.fallbackUrl}`
                );
            }
        }

        if (results.length === 0) {
            console.warn("[xoiche] Phân tích ra 0 trận đấu từ HTML");
            const stale = getStaleFallbackIfAvailable(res, "EMPTY_MATCHES");
            if (stale) {
                return res.end(stale);
            }
            res.setHeader('Cache-Control', 's-maxage=10, stale-while-revalidate=15');
            return res.end(`#EXTM3U\n\n#EXTINF:-1 group-title="${DEFAULT_GROUP_TITLE}", Không tìm thấy trận đấu nào.\nhttp://invalid`);
        }

        const finalM3U = `#EXTM3U\n\n${results.join("\n\n")}`;
        lastGoodM3U = finalM3U;
        lastGoodAt = Date.now();

        res.setHeader('Cache-Control', 's-maxage=120, stale-while-revalidate=60');
        return res.end(finalM3U);
    } catch (err) {
        console.warn(`[xoiche] Lỗi không mong đợi: ${err && err.message ? err.message : err}`);
        const stale = getStaleFallbackIfAvailable(res, "UNEXPECTED_ERROR");
        if (stale) {
            return res.end(stale);
        }
        res.setHeader('Cache-Control', 's-maxage=10, stale-while-revalidate=15');
        return res.end(fallbackM3U);
    }
};
