/**
 * IndraStra NewsML Worker
 * Public read-only API and scheduled Blogger Atom ingestion.
 * Ingestion is scheduled; no public write endpoint exists.
 */
const PAGE_SIZE = 25;
const FEED_URL = "https://www.indrastra.com/feeds/posts/default?alt=atom&max-results=25";
const SOURCE = "indrastra-blogger";
const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#0052D0"/>
  <path d="M15 48V16h8l18 20V16h8v32h-8L23 28v20z" fill="#fff"/>
  <circle cx="51" cy="13" r="5" fill="#8FC1FF"/>
</svg>`;
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data, null, 2), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers }
});
const xml = (body, status = 200) => new Response(body, {
  status, headers: { "content-type": "application/vnd.iptc.g2.newsitem+xml; charset=utf-8", "cache-control": "no-store" }
});
const esc = (s = "") => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "").replace(/[<>&'"]/g, c => ({ "<":"&lt;", ">":"&gt;", "&":"&amp;", "'":"&apos;", '"':"&quot;" }[c]));
const decodeXml = (s = "") => String(s).replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&apos;/g,"'");
const cleanText = (s = "") => decodeXml(s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1").replace(/<[^>]*>/g," ")).replace(/\s+/g," ").trim();
const tag = (xml, name) => {
  const re = new RegExp("<(?:[\\w.-]+:)?"+name+"(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[\\w.-]+:)?"+name+">","i");
  return (xml.match(re)||[])[1] || "";
};
const atomEntries = (feed) => {
  const entries = feed.match(/<entry(?:\s[^>]*)?>[\s\S]*?<\/entry>/gi) || [];
  return entries.map(e => {
    const id = cleanText(tag(e,"id"));
    const title = cleanText(tag(e,"title"));
    const published = cleanText(tag(e,"published")) || cleanText(tag(e,"issued"));
    const updated = cleanText(tag(e,"updated")) || published;
    const author = cleanText(tag(tag(e,"author"),"name"));
    const contentRaw = tag(e,"content") || tag(e,"summary");
    const body = decodeXml(contentRaw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1"));
    const links = [...e.matchAll(/<link\b([^>]*)\/?\s*>/gi)].map(m=>m[1]);
    const alternate = links.find(a=>/rel\s*=\s*["']alternate["']/i.test(a)) || links.find(a=>/href\s*=/.test(a));
    const url = alternate?.match(/href\s*=\s*["']([^"']+)["']/i)?.[1] || "";
    const type = contentRaw.match(/type\s*=\s*["']([^"']+)["']/i)?.[1] || "html";
    return { sourceId:id, title, published, updated, author, url:decodeXml(url), bodyHtml:type==="text"?esc(body):body };
  }).filter(a=>a.sourceId && a.title && a.url);
};
const stripHtml = (html="") => cleanText(html.replace(/<script[\s\S]*?<\/script>/gi," ").replace(/<style[\s\S]*?<\/style>/gi," ").replace(/<[^>]+>/g," "));
const sha256 = async (text) => {
  const bytes = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest("SHA-256",bytes);
  return [...new Uint8Array(hash)].map(b=>b.toString(16).padStart(2,"0")).join("");
};
const uuid = () => crypto.randomUUID();
const isoDate = (value, fallback) => {
  const candidate = value || fallback || new Date().toISOString();
  const parsed = new Date(candidate);
  return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
};

export function encodeArticleCursor(createdAt, id) {
  if (typeof createdAt !== "string" || !Number.isFinite(Date.parse(createdAt)) || !Number.isSafeInteger(Number(id)) || Number(id) < 1) throw new Error("Invalid article cursor values");
  return btoa(JSON.stringify({ createdAt, id: Number(id) })).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
export function decodeArticleCursor(token) {
  if (typeof token !== "string" || token.length < 8 || token.length > 512 || !/^[A-Za-z0-9_-]+$/.test(token)) return null;
  try {
    const base64 = token.replace(/-/g, "+").replace(/_/g, "/");
    const value = JSON.parse(atob(base64 + "=".repeat((4 - base64.length % 4) % 4)));
    if (!value || typeof value.createdAt !== "string" || !Number.isFinite(Date.parse(value.createdAt)) || !Number.isSafeInteger(value.id) || value.id < 1) return null;
    return { createdAt: value.createdAt, id: value.id };
  } catch { return null; }
}

export function getStartIndex(value) {
  try {
    const parsed = new URL(value, FEED_URL);
    const raw = parsed.searchParams.get("start-index");
    if (raw === null) return null;
    const index = Number(raw);
    return Number.isSafeInteger(index) && index > 0 ? index : null;
  } catch {
    return null;
  }
}

export function extractNextPageURL(feed, pageUrl) {
  const links = [...String(feed || "").matchAll(/<(?:[\w.-]+:)?link\b([^>]*)\/?\s*>/gi)].map(match => match[1]);
  const next = links.find(attributes => /\brel\s*=\s*["']next["']/i.test(attributes));
  const href = next?.match(/\bhref\s*=\s*["']([^"']+)["']/i)?.[1];
  return href ? new URL(decodeXml(href), pageUrl).toString() : null;
}

export function assertForwardCursor(currentUrl, nextUrl, expectedIncrement = null) {
  if (!nextUrl) return true;
  const current = new URL(currentUrl, FEED_URL);
  const next = new URL(nextUrl, current);
  if (next.protocol !== "https:" ||
      !["www.indrastra.com", "indrastra.com", "www.blogger.com"].includes(next.hostname) ||
      !next.pathname.startsWith("/feeds/")) {
    throw new Error("Rejected unexpected Blogger pagination URL");
  }
  if (next.origin !== current.origin || next.pathname !== current.pathname) {
    throw new Error("Blogger pagination changed feed identity");
  }
  const currentIndex = getStartIndex(current.toString());
  const nextIndex = getStartIndex(next.toString());
  if (currentIndex !== null && nextIndex !== null && nextIndex <= currentIndex) {
    throw new Error("Blogger pagination cursor did not advance: " + currentIndex + " -> " + nextIndex);
  }
  if (currentIndex !== null && nextIndex === null) {
    throw new Error("Blogger pagination dropped the start-index cursor");
  }
  if (currentIndex !== null && nextIndex !== null && Number.isSafeInteger(expectedIncrement) &&
      nextIndex !== currentIndex + expectedIncrement) {
    throw new Error("Blogger pagination skipped or repeated entries: expected " +
      (currentIndex + expectedIncrement) + " but received " + nextIndex);
  }
  return true;
}

export function buildHealthPayload(state, run, now = Date.now()) {
  const backfillComplete = Number(state?.backfill_complete || 0) === 1;
  const startedAt = run?.started_at ? Date.parse(run.started_at) : NaN;
  const ageSeconds = run?.status === "running" && Number.isFinite(startedAt)
    ? Math.max(0, Math.floor((now - startedAt) / 1000))
    : null;
  const stale = run?.status === "running" && ageSeconds !== null && ageSeconds > 10 * 60;
  return {
    status: run?.status === "failed" || stale ? "degraded" : "ok",
    service: "IndraStra NewsML",
    version: "0.2.0",
    database: "connected",
    ingestion: {
      mode: backfillComplete ? "incremental" : "backfill",
      backfillComplete,
      nextStartIndex: state?.next_url ? getStartIndex(state.next_url) : null,
      lastRun: run ? {
        id: run.id,
        status: run.status,
        startedAt: run.started_at,
        completedAt: run.completed_at,
        recordsSeen: Number(run.records_seen || 0),
        recordsCreated: Number(run.records_created || 0),
        recordsUpdated: Number(run.records_updated || 0),
        ageSeconds,
        stale: Boolean(stale)
      } : null
    }
  };
}

export function generateNewsMLG2(article) {
  const published = article.published_at ? isoDate(article.published_at) : null;
  const updated = isoDate(article.updated_at, published || undefined);
  const language = String(article.language || "en");
  const version = Math.max(1, Number(article.version_number) || 1);
  const guid = article.uuid ? "urn:uuid:" + article.uuid : "urn:indrastra:newsml:" + article.id;
  const publisher = article.publisher || "IndraStra Global";
  const author = article.author ? `<creator><name>${esc(article.author)}</name></creator>` : "";
  const firstCreated = published ? `<firstCreated>${published}</firstCreated>` : "";
  const contentCreated = published ? `<contentCreated>${published}</contentCreated>` : "";
  const modified = published && updated !== published ? `<contentModified>${updated}</contentModified>` : "";
  const body = String(article.body_text || "");
  return `<?xml version="1.0" encoding="UTF-8"?>
<newsItem xmlns="http://iptc.org/std/nar/2006-10-01/" guid="${esc(guid)}" version="${version}" standard="NewsML-G2" standardversion="2.36" conformance="power" xml:lang="${esc(language)}">
  <catalogRef href="https://iptc.org/std/catalog/catalog.IPTC-G2-Standards_42.xml"/>
  <itemMeta>
    <itemClass qcode="ninat:text"/>
    <provider><name>${esc(publisher)}</name></provider>
    <versionCreated>${updated}</versionCreated>
    ${firstCreated}
    <pubStatus qcode="stat:usable"/>
  </itemMeta>
  <contentMeta>
    ${contentCreated}
    ${modified}
    ${author}
    <language tag="${esc(language)}"/>
    <headline>${esc(article.headline || "")}</headline>
  </contentMeta>
  <contentSet>
    <inlineData contenttype="text/plain" xml:lang="${esc(language)}">${esc(body)}</inlineData>
  </contentSet>
</newsItem>`;
}

async function ingest(env) {
  if (!env.DB) throw new Error("D1 binding DB unavailable");

  // Close abandoned runs so they remain visible as failures, not permanently "running".
  // started_at is stored as canonical UTC ISO-8601 text. Compare it directly
  // so the (status, started_at) index can satisfy both predicates without
  // scanning the historical sync_runs table or applying a function per row.
  const staleCutoff = "strftime('%Y-%m-%dT%H:%M:%fZ','now','-15 minutes')";
  await env.DB.prepare(
    "UPDATE sync_runs SET status='failed', completed_at=?, error_message=COALESCE(error_message,'Recovered stale run after worker interruption') WHERE status='running' AND started_at <= " + staleCutoff
  ).bind(new Date().toISOString()).run();

  const active = await env.DB.prepare(
    "SELECT id FROM sync_runs WHERE status='running' AND started_at > " + staleCutoff + " LIMIT 1"
  ).first();
  if (active) return {status:"skipped",reason:"another ingestion is active",activeRunId:active.id};

  const state = await env.DB.prepare("SELECT next_url,backfill_complete FROM ingestion_state WHERE source=?").bind(SOURCE).first();
  const backfillComplete = Number(state?.backfill_complete || 0) === 1;
  const started = new Date().toISOString();
  const run = await env.DB.prepare("INSERT INTO sync_runs (source,started_at,status) VALUES (?,?,'running')").bind(SOURCE,started).run();
  const runId = run.meta.last_row_id;
  let seen=0, created=0, updated=0, pagesFetched=0;

  try {
    let nextUrl = backfillComplete ? FEED_URL : (state?.next_url || FEED_URL);
    const pageLimit = 1; // Keep each scheduled invocation to one Blogger page to stay within Worker CPU limits.
    const visited = new Set();

    while (nextUrl && pagesFetched < pageLimit) {
      const pageUrl = new URL(nextUrl, FEED_URL);
      pageUrl.searchParams.set("max-results", String(PAGE_SIZE));
      if (pageUrl.protocol !== "https:" ||
          !["www.indrastra.com","indrastra.com","www.blogger.com"].includes(pageUrl.hostname) ||
          !pageUrl.pathname.startsWith("/feeds/")) {
        throw new Error("Rejected unexpected Blogger pagination URL: " + pageUrl.origin + pageUrl.pathname);
      }
      const normalizedUrl = pageUrl.toString();
      if (visited.has(normalizedUrl)) throw new Error("Blogger pagination loop detected");
      visited.add(normalizedUrl);

      const response = await fetch(normalizedUrl, {
        headers: {"user-agent":"IndraStra-NewsML/0.2 (+https://newsml.indrastra.com)"},
        redirect: "follow"
      });
      if (!response.ok) throw new Error("Blogger feed HTTP " + response.status + " at page " + (pagesFetched+1));
      const finalUrl = new URL(response.url || normalizedUrl);
      if (finalUrl.protocol !== "https:" ||
          !["www.indrastra.com","indrastra.com","www.blogger.com"].includes(finalUrl.hostname) ||
          !finalUrl.pathname.startsWith("/feeds/")) {
        throw new Error("Blogger feed redirected to an unapproved URL");
      }

      const feed = await response.text();
      pagesFetched++;
      const entries = atomEntries(feed);
      seen += entries.length;

      for (const a of entries) {
        const text = stripHtml(a.bodyHtml);
        const hash = await sha256([a.title,a.bodyHtml,a.author,a.published,a.updated].join("\n"));
        let existing = await env.DB.prepare(
          "SELECT id,uuid,canonical_url,source_id,headline,body_html,body_text,author,published_at,updated_at FROM articles WHERE canonical_url=? OR (source_platform='blogger' AND source_id=?) LIMIT 1"
        ).bind(a.url,a.sourceId).first();

        if (!existing) {
          // D1 batch is transactional. Related rows are selected by the source key,
          // avoiding a partial article/identifier/version write on an interrupted run.
          await env.DB.batch([
            env.DB.prepare(
              "INSERT INTO articles (uuid,canonical_url,source_platform,source_id,headline,language,publisher,author,published_at,updated_at,content_type,status,body_html,body_text) VALUES (?,?, 'blogger',?,?,'en','IndraStra Global',?,?,?,'article','published',?,?) ON CONFLICT(canonical_url) DO NOTHING"
            ).bind(uuid(),a.url,a.sourceId,a.title,a.author||null,a.published||null,a.updated||null,a.bodyHtml,text),
            env.DB.prepare(
              "INSERT INTO article_identifiers (article_id,scheme,identifier) SELECT id,'blogger',? FROM articles WHERE canonical_url=? OR (source_platform='blogger' AND source_id=?) ORDER BY CASE WHEN canonical_url=? THEN 0 ELSE 1 END LIMIT 1 ON CONFLICT(scheme,identifier) DO NOTHING"
            ).bind(a.sourceId,a.url,a.sourceId,a.url),
            env.DB.prepare(
              "INSERT INTO article_versions (article_id,version_number,headline,body_html,body_text,metadata_json) SELECT id,1,?,?,?,? FROM articles WHERE canonical_url=? OR (source_platform='blogger' AND source_id=?) ORDER BY CASE WHEN canonical_url=? THEN 0 ELSE 1 END LIMIT 1 ON CONFLICT(article_id,version_number) DO NOTHING"
            ).bind(a.title,a.bodyHtml,text,JSON.stringify({sourceId:a.sourceId,canonicalUrl:a.url,author:a.author,published:a.published,updated:a.updated,hash}),a.url,a.sourceId,a.url)
          ]);
          existing = await env.DB.prepare(
            "SELECT id,uuid,canonical_url,source_id,headline,body_html,body_text,author,published_at,updated_at FROM articles WHERE canonical_url=? OR (source_platform='blogger' AND source_id=?) LIMIT 1"
          ).bind(a.url,a.sourceId).first();
          if (!existing) throw new Error("Article write did not produce a retrievable record: " + a.sourceId);
          created++;
        } else {
          const oldHash = await sha256([existing.headline,existing.body_html,existing.author,existing.published_at,existing.updated_at].join("\n"));
          if (oldHash !== hash) {
            const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM article_versions WHERE article_id=?").bind(existing.id).first();
            const versionNumber = Number(count?.n || 0) + 1;
            await env.DB.batch([
              env.DB.prepare("UPDATE articles SET headline=?,author=?,published_at=?,updated_at=?,body_html=?,body_text=?,modified_at=CURRENT_TIMESTAMP WHERE id=?")
                .bind(a.title,a.author||null,a.published||null,a.updated||null,a.bodyHtml,text,existing.id),
              env.DB.prepare("INSERT INTO article_versions (article_id,version_number,headline,body_html,body_text,metadata_json) VALUES (?,?,?,?,?,?) ON CONFLICT(article_id,version_number) DO NOTHING")
                .bind(existing.id,versionNumber,a.title,a.bodyHtml,text,JSON.stringify({sourceId:a.sourceId,canonicalUrl:a.url,author:a.author,published:a.published,updated:a.updated,hash}))
            ]);
            updated++;
          }
          // Repair missing auxiliary rows left by earlier interrupted writes.
          await env.DB.batch([
            env.DB.prepare("INSERT INTO article_identifiers (article_id,scheme,identifier) VALUES (?,'blogger',?) ON CONFLICT(scheme,identifier) DO NOTHING").bind(existing.id,a.sourceId),
            env.DB.prepare("INSERT INTO article_versions (article_id,version_number,headline,body_html,body_text,metadata_json) SELECT ?,1,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM article_versions WHERE article_id=?)")
              .bind(existing.id,a.title,a.bodyHtml,text,JSON.stringify({sourceId:a.sourceId,canonicalUrl:a.url,author:a.author,published:a.published,updated:a.updated,hash}),existing.id)
          ]);
        }
      }

      if (backfillComplete) {
        // Once the archive is complete, incremental runs inspect only the newest
        // page. Keep the completion flag and null cursor; do not restart backfill.
        nextUrl = null;
      } else {
        const candidate = extractNextPageURL(feed, pageUrl);
        if (candidate && visited.has(candidate)) throw new Error("Blogger pagination loop detected");
        const pageEntryCount = (feed.match(/<entry(?:\s[^>]*)?>/gi) || []).length;
        if (pageEntryCount !== entries.length) {
          throw new Error("Blogger page contains malformed or unsupported Atom entries");
        }
        assertForwardCursor(pageUrl.toString(), candidate, pageEntryCount);
        nextUrl = candidate;

        // Compare-and-swap the continuation URL. A stale or concurrent invocation
        // cannot overwrite a newer cursor or silently move the archive backwards.
        const complete = !nextUrl;
        const cursorWrite = await env.DB.prepare(
          "UPDATE ingestion_state SET next_url=?,backfill_complete=?,updated_at=? WHERE source=? AND next_url IS ?"
        ).bind(complete ? null : nextUrl, complete ? 1 : 0, new Date().toISOString(), SOURCE, state?.next_url ?? null).run();
        if (Number(cursorWrite.meta?.changes || 0) !== 1) {
          throw new Error("Ingestion cursor changed concurrently; refusing to overwrite it");
        }
      }
    }

    const completedState = await env.DB.prepare("SELECT backfill_complete,next_url FROM ingestion_state WHERE source=?").bind(SOURCE).first();
    const complete = Number(completedState?.backfill_complete || 0) === 1;
    await env.DB.prepare(
      "UPDATE sync_runs SET completed_at=?,status='completed',records_seen=?,records_created=?,records_updated=? WHERE id=?"
    ).bind(new Date().toISOString(),seen,created,updated,runId).run();
    return {status:"completed",runId,recordsSeen:seen,recordsCreated:created,recordsUpdated:updated,pagesFetched,backfillComplete:complete,nextPage:completedState?.next_url||null};
  } catch(e) {
    await env.DB.prepare(
      "UPDATE sync_runs SET completed_at=?,status='failed',records_seen=?,records_created=?,records_updated=?,error_message=? WHERE id=?"
    ).bind(new Date().toISOString(),seen,created,updated,String(e?.message||e),runId).run();
    throw e;
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    if (request.method !== "GET" && request.method !== "HEAD") {
      return json({ error: "method_not_allowed", message: "Public endpoints are read-only." }, 405, { allow: "GET, HEAD" });
    }
    if (path === "/favicon.svg") return new Response(FAVICON_SVG, { headers: { "content-type": "image/svg+xml; charset=utf-8", "cache-control": "public, max-age=86400, s-maxage=604800", "x-content-type-options": "nosniff" } });
    if (path === "/" || path === "/index.html") return new Response("<!doctype html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<meta name=\"description\" content=\"IndraStra NewsML is an independent structured publishing and content-exchange infrastructure deployed by IndraStra Global, with structured content exchange based on IPTC NewsML-G2.\">\n<meta name=\"theme-color\" content=\"#0052D0\">\n<link rel=\"icon\" type=\"image/svg+xml\" href=\"/favicon.svg\">\n<link rel=\"shortcut icon\" href=\"/favicon.svg\">\n<title>IndraStra NewsML | Structured Publishing & Content Exchange</title>\n<style>\n:root{--ink:#202a35;--muted:#596b80;--blue:#0052D0;--navy:#0052D0;--pale:#e5f0fc;--line:#d5d5d5;--bg:#efefef;--max:1120px}\n*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;font-family:Inter,ui-sans-serif,system-ui,-apple-system,\"Segoe UI\",Roboto,Arial,sans-serif;color:var(--ink);line-height:1.65;background:#fff}a{color:var(--blue);text-decoration:none}a:hover{text-decoration:underline}.wrap{width:min(var(--max),calc(100% - 44px));margin-inline:auto}\nheader{position:sticky;top:0;z-index:10;background:rgba(255,255,255,.96);backdrop-filter:blur(10px);border-bottom:1px solid var(--line)}.nav{min-height:74px;display:flex;align-items:center;justify-content:space-between;gap:24px}.brand{display:flex;align-items:center;color:var(--ink);min-width:0}.brandlogo{display:block;width:300px;height:auto;max-width:min(42vw,300px)}.navlinks{display:flex;gap:23px;align-items:center;font-size:13px;font-weight:650}.navlinks a{color:#40536c}\n.hero{background:radial-gradient(circle at 83% 20%,rgba(255,255,255,.24),transparent 31%),linear-gradient(118deg,#0052D0,#0755b8 72%,#084a9e);color:#fff;padding:86px 0 82px}.eyebrow{color:#a9caff;text-transform:uppercase;letter-spacing:.16em;font-size:11px;font-weight:800}.hero h1{max-width:800px;font-size:clamp(39px,6vw,66px);line-height:1.04;letter-spacing:-.055em;margin:18px 0}.hero .sub{font-size:19px;color:#d9e6f8;max-width:780px;margin:0}.actions{display:flex;gap:12px;flex-wrap:wrap;margin-top:30px}.btn{display:inline-flex;align-items:center;justify-content:center;padding:11px 17px;border-radius:8px;font-size:13px;font-weight:750}.btn.primary{background:#fff;color:#12345b}.btn.outline{border:1px solid #8ba8ca;color:#fff}\n.facts{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:46px}.fact{border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.07);border-radius:10px;padding:14px 16px}.fact strong{display:block;color:#fff;font-size:14px}.fact span{display:block;color:#c4d7ef;font-size:11px;margin-top:2px}\n.section{padding:66px 0}.section.alt{background:var(--bg)}.section.dark{background:var(--navy);color:#fff}.section h2{font-size:30px;line-height:1.2;letter-spacing:-.035em;margin:0 0 12px}.section.dark h2{color:#fff}.lead{max-width:820px;color:var(--muted);margin:0 0 30px}.dark .lead{color:#c4d2e4}.kicker{font-size:11px;text-transform:uppercase;letter-spacing:.14em;color:var(--blue);font-weight:800;margin-bottom:10px}.dark .kicker{color:#9dc2ff}\n.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}.card{background:#fff;border:1px solid var(--line);border-radius:12px;padding:22px}.card h3{font-size:16px;line-height:1.3;margin:0 0 8px}.card p{color:var(--muted);font-size:13px;margin:0}.num{display:inline-grid;place-items:center;width:30px;height:30px;border-radius:8px;background:var(--pale);color:var(--blue);font-size:12px;font-weight:850;margin-bottom:12px}\n.callout{border:1px solid #c9dcf8;background:#e5f0fc;border-radius:12px;padding:19px 21px;color:#2a4567;font-size:13px}.callout strong{color:#123e7b}.callout.warning{background:#fff9ec;border-color:#f2dfb5;color:#6d521b}.callout.warning strong{color:#6a4800}\n.arch{display:grid;grid-template-columns:1fr auto 1fr auto 1fr;gap:10px;align-items:center;margin:25px 0 0}.archbox{background:#fff;border:1px solid var(--line);border-radius:10px;padding:17px;text-align:center}.archbox b{display:block;font-size:14px}.archbox small{color:var(--muted);font-size:11px}.arr{color:var(--blue);font-size:22px;font-weight:800}\n.tablewrap{overflow:auto;border:1px solid var(--line);border-radius:10px;background:#fff}table{border-collapse:collapse;width:100%;min-width:720px}th,td{text-align:left;padding:12px 15px;border-bottom:1px solid var(--line);font-size:12px;vertical-align:top}th{background:#efefef;color:#334861;font-size:11px;text-transform:uppercase;letter-spacing:.06em}td code{font-size:12px;color:#174f9d;white-space:nowrap}.pill{display:inline-block;border-radius:99px;padding:3px 8px;font-size:10px;font-weight:800;background:#eef2f6;color:#506174}.pill.live{background:#e8f5ed;color:#20633a}.pill.dev{background:#fff3d9;color:#795400}\n.two{display:grid;grid-template-columns:1fr 1fr;gap:25px}.list{padding-left:20px;color:var(--muted);font-size:13px}.list li{margin:7px 0}.contactbox{border:1px solid rgba(255,255,255,.2);border-radius:12px;padding:22px;background:rgba(255,255,255,.05)}.contactbox h3{margin:0 0 8px}.contactbox p{color:#c6d5e7;font-size:13px;margin:0 0 12px}\nfooter{background:#0052D0;color:#bfcee1;padding:29px 0;font-size:12px}.foot{display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap}.foot a{color:#d4e4fa}\n@media(max-width:800px){.nav{align-items:flex-start;padding:15px 0;flex-direction:column}.navlinks{gap:14px;flex-wrap:wrap}.facts{grid-template-columns:repeat(2,1fr)}.grid{grid-template-columns:repeat(2,1fr)}.arch{grid-template-columns:1fr}.arr{transform:rotate(90deg);text-align:center}.two{grid-template-columns:1fr}.section{padding:48px 0}}\n@media(max-width:520px){.grid{grid-template-columns:1fr}.hero{padding:60px 0}.hero .sub{font-size:16px}.facts{grid-template-columns:1fr 1fr}}\n</style>\n</head>\n<body>\n<header><div class=\"wrap nav\">\n<a class=\"brand\" href=\"/\" aria-label=\"IndraStra NewsML\"><img class=\"brandlogo\" src=\"https://raw.githubusercontent.com/indrastra/indrastra-newsml/main/assets/indrastra-newsml-logo-optimized.webp\" alt=\"IndraStra® NewsML\" width=\"1200\" height=\"123\" fetchpriority=\"high\" decoding=\"async\" /></a>\n<nav class=\"navlinks\" aria-label=\"Main navigation\"><a href=\"#overview\">Overview</a><a href=\"#objectives\">Objectives</a><a href=\"#technology\">Technology</a><a href=\"#interfaces\">Interfaces</a><a href=\"#pagination\">Archive pagination</a><a href=\"#governance\">Governance</a><a href=\"#contact\">Contact</a></nav>\n</div></header>\n<main>\n<section class=\"hero\"><div class=\"wrap\">\n<div class=\"eyebrow\">An independent publishing infrastructure project by IndraStra Global</div>\n<h1>Structured publishing.<br>Standardized exchange.</h1>\n<p class=\"sub\">An independently operated, machine-readable news access service. It converts IndraStra's published articles into structured JSON and IPTC NewsML-G2 XML for downstream systems, applications and research workflows.</p>\n<div class=\"actions\"><a class=\"btn primary\" href=\"https://github.com/indrastra/indrastra-newsml\">View source repository</a><a class=\"btn outline\" href=\"#interfaces\">Explore service interfaces</a></div>\n<div class=\"facts\">\n<div class=\"fact\"><strong>IPTC NewsML-G2</strong><span>Standards-based content exchange</span></div>\n<div class=\"fact\"><strong>Cloudflare Workers</strong><span>Edge-delivered application</span></div>\n<div class=\"fact\"><strong>Independent D1 database</strong><span>Service-owned article records</span></div>\n<div class=\"fact\"><strong>Scheduled ingestion</strong><span>Every five minutes · incremental ingestion</span></div>\n</div></div></section>\n<section class=\"section\" id=\"overview\"><div class=\"wrap\">\n<div class=\"kicker\">01 / Project overview</div><h2>A structured layer between publishing and distribution</h2>\n<p class=\"lead\">Online articles are commonly published as web pages, but their metadata and structure can be interpreted differently by downstream platforms. IndraStra NewsML aims to add a consistent, standards-oriented representation that systems can retrieve, process and exchange.</p>\n<div class=\"callout\"><strong>Production status: operational.</strong> IndraStra NewsML is live on Cloudflare Workers with IPTC NewsML-G2 2.36 Power output, a public read-only API and scheduled Blogger ingestion. The historical pagination has reached its terminal page; D1 reports <strong>5,037 articles, 5,037 identifiers and 5,059 versions</strong>. The ingestion state is incremental with <code>backfill_complete=1</code> and no continuation cursor. The latest observed run (#578) completed successfully. Integrity checks found no duplicate source IDs or canonical URLs, no missing article identifiers, no orphan identifiers and no articles missing version records. The public health, API discovery, article-list, article-detail and XML endpoints returned HTTP 200 in the 3 December 2026 production smoke test. The five-minute schedule is being retained temporarily while the previously reported Blogger feed total is reconciled against eligible unique records. Recurring backups and external alert delivery are not yet configured.</div>\n</div></section>\n<section class=\"section alt\" id=\"objectives\"><div class=\"wrap\">\n<div class=\"kicker\">02 / Objectives</div><h2>Project objectives</h2><p class=\"lead\">The project is intended to provide an IndraStra-operated structured news access layer with clear provenance and standards-aligned metadata.</p>\n<div class=\"grid\">\n<div class=\"card\"><span class=\"num\">01</span><h3>Standardize editorial metadata</h3><p>Represent headlines, creators, publishers, dates, language, rights, subjects, locations and related entities consistently.</p></div>\n<div class=\"card\"><span class=\"num\">02</span><h3>Enable machine-readable exchange</h3><p>Provide NewsML-G2 XML and supporting APIs so compatible systems can retrieve and interpret article records.</p></div>\n<div class=\"card\"><span class=\"num\">03</span><h3>Improve content portability</h3><p>Separate article metadata and identity from a single website or content-management platform.</p></div>\n<div class=\"card\"><span class=\"num\">04</span><h3>Support the content lifecycle</h3><p>Track publication, updates, corrections, status changes and article versions with traceable history.</p></div>\n<div class=\"card\"><span class=\"num\">05</span><h3>Support distribution and discovery</h3><p>Expose structured feeds and article endpoints for downstream publishing, research and content systems.</p></div>\n<div class=\"card\"><span class=\"num\">06</span><h3>Remain interoperable</h3><p>Allow optional mappings to external identifiers and future platforms without making them dependencies.</p></div>\n</div></div></section>\n<section class=\"section\" id=\"audience\"><div class=\"wrap\">\n<div class=\"kicker\">03 / Who can use IndraStra NewsML</div><h2>Built for downstream news and information users</h2>\n<p class=\"lead\">NewsML makes IndraStra's published articles available in structured, machine-readable formats. Its end users are organisations and systems that consume, analyse, index, enrich or republish published news—not third-party publishers submitting content.</p>\n<div class=\"grid\">\n<div class=\"card\"><h3>News aggregators and discovery platforms</h3><p>Retrieve structured article metadata and content for indexing, search, categorisation and discovery.</p></div>\n<div class=\"card\"><h3>Newsrooms and publishing technology</h3><p>Integrate machine-readable article records into newsroom tools, content-management systems and editorial workflows.</p></div>\n<div class=\"card\"><h3>Media monitoring and intelligence services</h3><p>Process article metadata and content for monitoring, topic tracking, entity analysis and media intelligence.</p></div>\n<div class=\"card\"><h3>AI developers and application builders</h3><p>Connect applications, agents and language-model workflows to structured news records through the public API.</p></div>\n<div class=\"card\"><h3>Libraries and research institutions</h3><p>Use structured metadata for discovery, digital collections, research datasets and information services.</p></div>\n<div class=\"card\"><h3>Data platforms and analysts</h3><p>Consume JSON and NewsML-G2 XML for data processing, analytics, archiving and interoperability.</p></div>\n</div>\n<div class=\"callout\" style=\"margin-top:20px\"><strong>Access model:</strong> Public read-only consumption. No user account or API key is required for basic access. Content ingestion into the NewsML service is managed internally by IndraStra; third-party publisher upload, authenticated ingestion and distribution accounts are outside the service scope.</div>\n</div></section>\n<section class=\"section\" id=\"technology\"><div class=\"wrap\">\n<div class=\"kicker\">03 / Technical architecture</div><h2>Independent, modular infrastructure</h2><p class=\"lead\">The standalone service is deployed on Cloudflare Workers. D1 stores service-owned article records and lifecycle metadata; scheduled ingestion currently advances the historical Blogger archive one page per run.</p>\n<div class=\"arch\"><div class=\"archbox\"><b>Content sources</b><small>IndraStra.com / Blogger<br>Operator-managed source</small></div><div class=\"arr\">→</div><div class=\"archbox\"><b>NewsML service</b><small>Ingestion · metadata mapping<br>XML generation · API</small></div><div class=\"arr\">→</div><div class=\"archbox\"><b>Public interfaces</b><small>NewsML-G2 XML<br>JSON · feeds · discovery</small></div></div>\n<div class=\"grid\" style=\"margin-top:20px\">\n<div class=\"card\"><h3>Cloudflare Workers</h3><p>HTTP routing, service logic, XML/JSON responses, feed generation and scheduled ingestion tasks.</p></div>\n<div class=\"card\"><h3>Cloudflare D1</h3><p>Independent article records, identifiers, source references, versions and synchronization history.</p></div>\n<div class=\"card\"><h3>Cloudflare KV / Cache</h3><p>Optional caching for public responses and configuration, introduced when justified by operational requirements.</p></div>\n<div class=\"card\"><h3>IPTC NewsML-G2</h3><p>Primary structured news format, with implementation guided by official IPTC schemas, catalogs and NewsCodes.</p></div>\n<div class=\"card\"><h3>Source ingestion</h3><p>Operator-managed scheduled ingestion from the IndraStra.com Blogger Atom feed, with resumable pagination, source IDs and canonical URLs retained. No third-party publisher submission portal is offered.</p></div>\n<div class=\"card\"><h3>Validation and testing</h3><p>Automated XML schema checks, metadata tests, endpoint tests and regression tests before production use.</p></div>\n</div>\n</div></section>\n<section class=\"section alt\"><div class=\"wrap\">\n<div class=\"kicker\">04 / Identity and data model</div><h2>Independent article identity</h2><p class=\"lead\">NewsML maintains its own article identity and database. Its internal identity is not a substitute for a persistent identifier such as an ARK or DOI.</p>\n<div class=\"tablewrap\"><table><thead><tr><th>Field</th><th>Role</th><th>Design approach</th></tr></thead><tbody>\n<tr><td>Internal UUID</td><td>Database primary key</td><td>Generated internally and not exposed as the human-facing article reference.</td></tr>\n<tr><td>Public NewsML ID</td><td>Article reference within this service</td><td>Simple numeric public identifier, stable once assigned.</td></tr>\n<tr><td>Source ID</td><td>Origin-system traceability</td><td>Retain Blogger post ID or equivalent source record key.</td></tr>\n<tr><td>Canonical URL</td><td>Reader-facing source</td><td>Preserve the canonical published article URL.</td></tr>\n<tr><td>External identifiers</td><td>Cross-system mapping</td><td>Optional ARK, DOI or other identifiers; no dependency or assignment required for v1.</td></tr>\n</tbody></table></div>\n</div></section>\n<section class=\"section alt\" id=\"interfaces\"><div class=\"wrap\">\n<div class=\"kicker\">05 / Service interfaces</div><h2>Live service interfaces</h2><p class=\"lead\">Access the deployed read-only service endpoints directly. These links provide service health, API discovery, article records and NewsML-G2 2.36 Power XML. The live XML endpoint has passed the official IPTC 2.36 Power XSD and Catalog 42 validation.</p>\n<div class=\"grid\">\n<div class=\"card\"><span class=\"num\">01</span><h3>Health check</h3><p>Verify the service endpoint.</p><p style=\"margin-top:14px\"><a class=\"btn primary\" href=\"/health\" target=\"_blank\" rel=\"noopener\">Open health check</a></p></div>\n<div class=\"card\"><span class=\"num\">02</span><h3>API discovery</h3><p>Start here to identify the available public endpoints and their routes.</p><p style=\"margin-top:14px\"><a class=\"btn primary\" href=\"/api/v1\" target=\"_blank\" rel=\"noopener\">Open API discovery</a></p></div>\n<div class=\"card\"><span class=\"num\">03</span><h3>Articles API — primary entry point</h3><p>Use this endpoint as the starting point for downstream ingestion. It returns up to 100 published article records per request.</p><p style=\"margin-top:14px\"><a class=\"btn primary\" href=\"/api/v1/articles?limit=100\" target=\"_blank\" rel=\"noopener\">View article list</a></p></div>\n<div class=\"card\"><span class=\"num\">04</span><h3>Article detail JSON</h3><p>Retrieve a single article using its numeric ID. Example article: ID 1.</p><p style=\"margin-top:14px\"><a class=\"btn primary\" href=\"/api/v1/articles/1\" target=\"_blank\" rel=\"noopener\">View example article JSON</a></p><p style=\"margin-top:10px\"><code>/api/v1/articles/{id}</code></p></div>\n<div class=\"card\"><span class=\"num\">05</span><h3>NewsML-G2 XML</h3><p>Access an article's XML representation. Example article: ID 1.</p><p style=\"margin-top:14px\"><a class=\"btn primary\" href=\"/article/1.xml\" target=\"_blank\" rel=\"noopener\">View example NewsML XML</a></p><p style=\"margin-top:10px\"><code>/article/{id}.xml</code></p></div>\n<div class=\"card\"><span class=\"num\">06</span><h3>Source repository</h3><p>Review source code and project documentation.</p><p style=\"margin-top:14px\"><a class=\"btn primary\" href=\"https://github.com/indrastra/indrastra-newsml\" target=\"_blank\" rel=\"noopener\">Open GitHub</a></p></div>\n</div><div class=\"callout\" style=\"margin-top:20px\"><strong>Quick access:</strong> <a href=\"/health\" target=\"_blank\" rel=\"noopener\">Health</a> · <a href=\"/api/v1\" target=\"_blank\" rel=\"noopener\">API</a> · <a href=\"/api/v1/articles?limit=100\" target=\"_blank\" rel=\"noopener\">Articles</a> · <a href=\"/api/v1/articles/1\" target=\"_blank\" rel=\"noopener\">Example article JSON</a> · <a href=\"/article/1.xml\" target=\"_blank\" rel=\"noopener\">Example NewsML XML</a>.</div>\n</div></section>\n<section class=\"section\" id=\"pagination\"><div class=\"wrap\">\n<div class=\"kicker\">07 / Complete archive retrieval</div><h2>Retrieve the full article archive with cursor pagination</h2>\n<p class=\"lead\">The Articles API returns up to 100 records per request. To consume the complete archive, an API client must follow the cursor returned with each page. The API does not return the entire archive in a single response.</p>\n<div class=\"callout\"><strong>Pagination workflow:</strong> Request the first page, read <code>pagination.nextCursor</code>, pass that value unchanged as the <code>cursor</code> query parameter on the next request, and repeat until <code>pagination.hasMore</code> is <code>false</code>. Cursors are opaque; clients should not decode, construct or modify them.</div>\n<div class=\"tablewrap\" style=\"margin-top:18px\"><table><thead><tr><th>Response field</th><th>Meaning</th><th>Client action</th></tr></thead><tbody>\n<tr><td><code>count</code></td><td>Number of records returned in the current page.</td><td>Process the records in <code>items</code>.</td></tr>\n<tr><td><code>pagination.limit</code></td><td>Maximum number of records requested for this page.</td><td>Use a value from 1 to 100; 100 is recommended for bulk retrieval.</td></tr>\n<tr><td><code>pagination.hasMore</code></td><td>Indicates whether another page is available.</td><td>Continue while this value is <code>true</code>.</td></tr>\n<tr><td><code>pagination.nextCursor</code></td><td>Opaque continuation token for the next page; it is <code>null</code> on the final page.</td><td>Pass the exact value as the next request's <code>cursor</code> parameter.</td></tr>\n</tbody></table></div>\n<h3 style=\"margin:24px 0 8px\">Example requests</h3>\n<ul class=\"list\">\n<li>First page: <code>GET /api/v1/articles?limit=100</code></li>\n<li>Next page: <code>GET /api/v1/articles?limit=100&amp;cursor=NEXT_CURSOR</code></li>\n<li>Continue using each response's new <code>pagination.nextCursor</code> until <code>pagination.hasMore</code> is <code>false</code>.</li>\n</ul>\n<h3 style=\"margin:24px 0 8px\">Client implementation example (JavaScript)</h3>\n<pre style=\"overflow:auto;background:#172b45;color:#edf4ff;padding:18px;border-radius:10px;font-size:12px;line-height:1.55\"><code>const base = \"https://newsml.indrastra.com/api/v1/articles\";\nlet cursor = null;\nconst allArticles = [];\n\ndo {\n  const url = new URL(base);\n  url.searchParams.set(\"limit\", \"100\");\n  if (cursor) url.searchParams.set(\"cursor\", cursor);\n\n  const response = await fetch(url);\n  if (!response.ok) throw new Error(\"NewsML API error: \" + response.status);\n\n  const page = await response.json();\n  allArticles.push(...page.items);\n  cursor = page.pagination.hasMore ? page.pagination.nextCursor : null;\n} while (cursor);\n\nconsole.log(\"Retrieved \" + allArticles.length + \" articles\");</code></pre>\n<div class=\"callout\" style=\"margin-top:18px\"><strong>Important:</strong> Pagination is for public, read-only archive consumption. No registration or API key is required for basic access. The API uses a stable descending order based on record creation time and article ID. See the <a href=\"https://github.com/indrastra/indrastra-newsml/blob/main/docs/API.md\">API documentation</a> for the complete contract.</div>\n</div></section>\n<section class=\"section alt\" id=\"governance\"><div class=\"wrap\">\n<div class=\"kicker\">06 / Access, privacy and governance</div><h2>Public access; operator-controlled ingestion</h2>\n<div class=\"two\"><div><h3>Public access model</h3><ul class=\"list\"><li>Public, read-only access to published article representations and discovery feeds.</li><li>No user registration or API key required for basic public reading in the initial design.</li><li>Rate limiting and abuse controls may be applied to protect service availability.</li></ul></div>\n<div><h3>Restricted operations</h3><ul class=\"list\"><li>Source ingestion, metadata modification and reprocessing are performed by IndraStra NewsML operators; no third-party publisher ingestion accounts or distribution portal are provided.</li><li>Administrative access is separate from public content access.</li><li>Source provenance, modification timestamps and version history are retained as part of the data model.</li></ul></div></div>\n<div class=\"callout\"><strong>Service scope:</strong> NewsML is a downstream access and interoperability layer for published IndraStra content. It is not a publisher onboarding, authenticated submission or third-party distribution-account platform.</div>\n</div></section>\n<section class=\"section dark\" id=\"contact\"><div class=\"wrap\">\n<div class=\"kicker\">07 / Publisher and contact</div><h2>About the publisher</h2><p class=\"lead\">IndraStra NewsML is developed and operated by IndraStra Global Publishing Solutions Inc., the publisher behind IndraStra's digital publishing and information services.</p>\n<div class=\"two\"><div class=\"contactbox\"><h3>IndraStra Global Publishing Solutions Inc.</h3><p>Publisher and project operator of IndraStra NewsML.</p><p>Website: <a href=\"https://www.indrastra.com\" style=\"color:#b9d5ff\">www.indrastra.com</a><br>Project repository: <a href=\"https://github.com/indrastra/indrastra-newsml\" style=\"color:#b9d5ff\">github.com/indrastra/indrastra-newsml</a></p><p>For project questions, technical issues and collaboration, use the public repository's issue tracker.</p></div>\n<div class=\"contactbox\"><h3>Standards and project resources</h3><p>IPTC: <a href=\"https://www.iptc.org/\" style=\"color:#b9d5ff\">iptc.org</a><br>NewsML-G2 standard: <a href=\"https://www.iptc.org/standards/newsml-g2/\" style=\"color:#b9d5ff\">IPTC NewsML-G2</a><br>Source code and issues: <a href=\"https://github.com/indrastra/indrastra-newsml\" style=\"color:#b9d5ff\">GitHub project</a></p><p>Project documentation and technical specifications will be maintained in the repository.</p></div></div>\n</div></section>\n</main>\n<footer><div class=\"wrap foot\"><div>© 2026 IndraStra Global Publishing Solutions Inc. · IndraStra NewsML</div><div><a href=\"https://github.com/indrastra/indrastra-newsml\">Source code</a> · <a href=\"https://www.indrastra.com\">IndraStra Global</a></div></div></footer>\n</body></html>", { headers: { "content-type": "text/html; charset=utf-8" } });
    if (path === "/health") {
      if (!env.DB) return json({ status: "degraded", service: "IndraStra NewsML", database: "unavailable" }, 503);
      try {
        const [state, run] = await Promise.all([
          env.DB.prepare("SELECT next_url,backfill_complete,updated_at FROM ingestion_state WHERE source=?").bind(SOURCE).first(),
          env.DB.prepare("SELECT id,started_at,completed_at,status,records_seen,records_created,records_updated FROM sync_runs WHERE source=? ORDER BY id DESC LIMIT 1").bind(SOURCE).first()
        ]);
        const payload = buildHealthPayload(state, run);
        return json(payload, payload.status === "degraded" ? 503 : 200);
      } catch {
        return json({ status: "degraded", service: "IndraStra NewsML", database: "query_failed" }, 503);
      }
    }
    if (path === "/api/v1") return json({ service: "IndraStra NewsML API", version: "v1", endpoints: ["/health", "/api/v1/articles?limit=100", "/api/v1/articles/{id}", "/article/{id}.xml"], pagination: { type: "keyset_cursor", parameter: "cursor", order: "created_at_desc_id_desc", maxLimit: 100 } });
    if (!env.DB) return json({ error: "database_unavailable" }, 503);
    if (path === "/api/v1/articles") {
      const rawLimit = url.searchParams.get("limit");
      const limit = rawLimit === null ? 20 : Number(rawLimit);
      if (!Number.isInteger(limit) || limit < 1 || limit > 100) return json({ error: "invalid_limit", message: "limit must be an integer from 1 to 100." }, 400);
      const rawCursor = url.searchParams.get("cursor");
      const cursor = rawCursor === null ? null : decodeArticleCursor(rawCursor);
      if (rawCursor !== null && !cursor) return json({ error: "invalid_cursor", message: "The cursor is malformed or invalid." }, 400);
      const columns = "id, uuid, canonical_url, headline, language, publisher, author, published_at, updated_at, content_type, created_at";
      // The matching composite index is (status, created_at DESC, id DESC),
      // allowing both the first page and keyset continuation to avoid sorting/scanning.
      const sql = cursor
        ? `SELECT ${columns} FROM articles WHERE status='published' AND (created_at < ? OR (created_at = ? AND id < ?)) ORDER BY created_at DESC, id DESC LIMIT ?`
        : `SELECT ${columns} FROM articles WHERE status='published' ORDER BY created_at DESC, id DESC LIMIT ?`;
      const statement = cursor ? env.DB.prepare(sql).bind(cursor.createdAt, cursor.createdAt, cursor.id, limit + 1) : env.DB.prepare(sql).bind(limit + 1);
      const result = await statement.all();
      const fetched = result.results || [];
      const hasMore = fetched.length > limit;
      const page = fetched.slice(0, limit);
      const last = page[page.length - 1];
      const items = page.map(({ created_at, ...article }) => article);
      return json({ items, count: items.length, pagination: { limit, hasMore, nextCursor: hasMore && last ? encodeArticleCursor(last.created_at, last.id) : null } });
    }
    const articleMatch = path.match(/^\/api\/v1\/articles\/(\d+)$/);
    if (articleMatch) {
      const article = await env.DB.prepare("SELECT id, uuid, canonical_url, headline, language, publisher, author, published_at, updated_at, content_type, body_html, body_text FROM articles WHERE id=? AND status='published'").bind(articleMatch[1]).first();
      return article ? json(article) : json({ error: "not_found" }, 404);
    }
    const xmlMatch = path.match(/^\/article\/(\d+)\.xml$/);
    if (xmlMatch) {
      const a = await env.DB.prepare("SELECT id, uuid, canonical_url, headline, language, publisher, author, published_at, updated_at, content_type, body_text, (SELECT MAX(version_number) FROM article_versions WHERE article_id=articles.id) AS version_number FROM articles WHERE id=? AND status='published'").bind(xmlMatch[1]).first();
      if (!a) return json({ error: "not_found" }, 404);
      return xml(generateNewsMLG2(a));
    }
    return json({ error: "not_found" }, 404);
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(ingest(env).then(result=>console.log("NewsML ingestion:",result)).catch(error=>console.error("NewsML ingestion failed:",error)));
  }
};
