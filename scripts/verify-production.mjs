#!/usr/bin/env node

const DEFAULT_BASE_URL = 'https://katakatalab.com/writer-checker/';
const baseUrl = process.argv[2] || process.env.WRITER_CHECKER_BASE_URL || DEFAULT_BASE_URL;

function toAbsolute(pathOrUrl) {
    return new URL(pathOrUrl, baseUrl).toString();
}

async function fetchWithCheck(url, allowedTypes = []) {
    const res = await fetch(url, { redirect: 'follow' });
    if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${url}`);
    }
    if (allowedTypes.length) {
        const contentType = (res.headers.get('content-type') || '').split(';', 1)[0].trim().toLowerCase();
        if (!allowedTypes.includes(contentType)) {
            throw new Error(`Unexpected content-type "${contentType}" for ${url}`);
        }
    }
    return res;
}

function findAsset(html, pattern, name) {
    const matched = html.match(pattern);
    if (!matched || !matched[1]) {
        throw new Error(`${name} not found in index.html`);
    }
    return matched[1];
}

async function main() {
    const indexUrl = toAbsolute('./');
    const indexRes = await fetchWithCheck(indexUrl, ['text/html']);
    const html = await indexRes.text();

    const stylePath = findAsset(html, /<link[^>]+href="([^"]*style(?:\.min)?\.css\?v=[^"]+)"/i, 'style.css');
    const v3StylePath = findAsset(html, /<link[^>]+href="([^"]*style-v3\.css(?:\?[^"\s]+)?)"/i, 'style-v3.css');
    const appPath = findAsset(html, /<script[^>]+src="([^"]*js\/app\.js\?v=[^"]+)"/i, 'app.js');

    const javascriptTypes = ['application/javascript', 'text/javascript'];
    const checks = [
        [toAbsolute(stylePath), ['text/css']],
        [toAbsolute(v3StylePath), ['text/css']],
        [toAbsolute(appPath), javascriptTypes],
        [toAbsolute('js/UIManager.js'), javascriptTypes],
        [toAbsolute('js/StorageManager.js'), javascriptTypes],
        [toAbsolute('js/RuleEngine.js'), javascriptTypes],
        [toAbsolute('js/RuleSchema.js'), javascriptTypes],
        [toAbsolute('js/AnalyticsManager.js'), javascriptTypes],
        [toAbsolute('js/PWAManager.js'), javascriptTypes],
        [toAbsolute('manifest.json')],
        [toAbsolute('sw.js'), javascriptTypes],
        [toAbsolute('icons/pwa-192.png'), ['image/png']],
        [toAbsolute('icons/pwa-512.png'), ['image/png']],
        [toAbsolute('icons/apple-touch-icon.png'), ['image/png']],
        [toAbsolute('robots.txt'), ['text/plain']],
        [toAbsolute('sitemap.xml'), ['application/xml', 'text/xml']]
    ];

    for (const [url, type] of checks) {
        await fetchWithCheck(url, type);
        console.log(`OK ${url}`);
    }

    console.log('Production verify passed.');
}

main().catch((err) => {
    console.error(`Production verify failed: ${err.message}`);
    process.exit(1);
});
