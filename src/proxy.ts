import { NextRequest, NextResponse } from "next/server";

const UPSTREAM = "https://520980.xyz";

const DEFAULT_TITLE = "okx的boost监控";
const DEFAULT_NOTIFY_URL = "https://t.me/+QIj10zUcR24yZTc1";
const DEFAULT_REBATE_URL = "https://web3.okx.com/join/HUANXI119";

type CachedResponse = {
  status: number;
  headers: [string, string][];
  body: string;
  expiresAt: number;
};

const cache = new Map<string, CachedResponse>();

function getTtlMs(req: NextRequest) {
  const action = req.nextUrl.searchParams.get("action");
  if (action === "get_realtime_values") return 10_000;
  const tab = req.nextUrl.searchParams.get("tab");
  if (tab) return 30_000;
  return 30_000;
}

function getTtlSeconds(req: NextRequest) {
  return Math.max(1, Math.floor(getTtlMs(req) / 1000));
}

function setCdnCacheHeaders(headers: Headers, req: NextRequest) {
  const ttl = getTtlSeconds(req);
  headers.set(
    "cache-control",
    `public, s-maxage=${ttl}, stale-while-revalidate=${ttl * 2}, stale-if-error=86400`
  );
}

function cacheKey(req: NextRequest) {
  return `${req.nextUrl.pathname}${req.nextUrl.search}`;
}

function withReplacements(html: string) {
  const title = process.env.SITE_TITLE || DEFAULT_TITLE;
  const notifyUrl = process.env.NAV_NOTIFY_URL || DEFAULT_NOTIFY_URL;
  const rebateUrl = process.env.NAV_REBATE_URL || DEFAULT_REBATE_URL;

  let out = html;

  out = out.replace(
    /<script[^>]*id="LA_COLLECT"[^>]*>[\s\S]*?<\/script>\s*/g,
    ""
  );
  out = out.replace(/<script>\s*LA\.init\([\s\S]*?\)\s*<\/script>\s*/g, "");
  out = out.replace(
    /<script[\s\S]*?cdn-cgi\/challenge-platform[\s\S]*?<\/script>\s*/g,
    ""
  );

  out = out.replaceAll("> OKX监控系统<", `> ${title}<`);
  out = out.replaceAll(">OKX监控系统<", `>${title}<`);
  out = out.replaceAll("</span> OKX监控系统", `</span> ${title}`);
  out = out.replaceAll('href="https://t.me/okx_longxin"', `href="${notifyUrl}"`);
  out = out.replaceAll('href="https://okx.520980.xyz"', `href="${rebateUrl}"`);

  return out;
}

export default async function proxy(req: NextRequest) {
  const pathname = req.nextUrl.pathname;
  const search = req.nextUrl.search;

  if (pathname.startsWith("/_next") || pathname.startsWith("/api")) {
    return NextResponse.next();
  }

  const key = cacheKey(req);
  const now = Date.now();
  const cached = cache.get(key);
  if (cached && cached.expiresAt > now) {
    const headers = new Headers(cached.headers);
    headers.set("x-clone-proxy", "1");
    headers.set("x-clone-cache", "hit");
    return new NextResponse(cached.body, { status: cached.status, headers });
  }

  const upstreamUrl = `${UPSTREAM}${pathname}${search}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  let upstreamRes: Response;
  try {
    upstreamRes = await fetch(upstreamUrl, {
      signal: controller.signal,
      cache: "no-store",
      headers: {
        accept: req.headers.get("accept") || "*/*",
        "accept-language":
          req.headers.get("accept-language") || "zh-CN,zh;q=0.9",
        "user-agent":
          req.headers.get("user-agent") ||
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
        referer: UPSTREAM,
        origin: UPSTREAM,
      },
    });
  } catch {
    if (cached) {
      const headers = new Headers(cached.headers);
      headers.set("x-clone-proxy", "1");
      headers.set("x-clone-cache", "stale");
      return new NextResponse(cached.body, { status: cached.status, headers });
    }
    const headers = new Headers();
    headers.set("content-type", "text/html; charset=UTF-8");
    headers.set("cache-control", "no-store");
    headers.set("x-clone-proxy", "1");
    headers.set("x-clone-cache", "miss");
    return new NextResponse(
      `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>服务不可用</title></head><body style="font-family:system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;padding:24px;background:#0b0e11;color:#eaecef"><h1 style="margin:0 0 8px 0;font-size:20px">服务不可用</h1><p style="margin:0 0 16px 0;color:#a7b0b8">上游站点暂时不可访问（可能被限制或网络超时）。请稍后刷新重试。</p><p style="margin:0"><a href="${UPSTREAM}" style="color:#2ebd85">打开上游站点</a></p></body></html>`,
      { status: 503, headers }
    );
  } finally {
    clearTimeout(timeout);
  }

  const contentType = upstreamRes.headers.get("content-type") || "";
  const ttlMs = getTtlMs(req);

  if (contentType.includes("text/html")) {
    const html = await upstreamRes.text();
    const modified = withReplacements(html);

    const headers = new Headers(upstreamRes.headers);
    headers.set("content-type", "text/html; charset=UTF-8");
    headers.delete("content-length");
    headers.set("x-clone-proxy", "1");
    headers.set("x-clone-cache", "miss");
    setCdnCacheHeaders(headers, req);

    cache.set(key, {
      status: upstreamRes.status,
      headers: Array.from(headers.entries()),
      body: modified,
      expiresAt: now + ttlMs,
    });

    return new NextResponse(modified, {
      status: upstreamRes.status,
      headers,
    });
  }

  if (
    contentType.includes("application/json") ||
    contentType.includes("text/plain")
  ) {
    const body = await upstreamRes.text();
    const headers = new Headers(upstreamRes.headers);
    headers.set("x-clone-proxy", "1");
    headers.set("x-clone-cache", "miss");
    headers.delete("content-length");
    setCdnCacheHeaders(headers, req);

    cache.set(key, {
      status: upstreamRes.status,
      headers: Array.from(headers.entries()),
      body,
      expiresAt: now + ttlMs,
    });

    return new NextResponse(body, { status: upstreamRes.status, headers });
  }

  const headers = new Headers(upstreamRes.headers);
  headers.set("x-clone-proxy", "1");
  headers.set("x-clone-cache", "miss");

  return new NextResponse(upstreamRes.body, {
    status: upstreamRes.status,
    headers,
  });
}

export const config = {
  matcher: ["/((?!_next).*)"],
};
