/**
 * IndraStra NewsML Worker
 * Public read API. Write and ingestion endpoints are not exposed.
 * Uses the provisioned D1 schema already present in the account.
 */
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data, null, 2), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers }
});
const xml = (body, status = 200) => new Response(body, {
  status, headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "no-store" }
});
const esc = (s = "") => String(s).replace(/[<>&'"]/g, c => ({ "<":"&lt;", ">":"&gt;", "&":"&amp;", "'":"&apos;", '"':"&quot;" }[c]));
const published = "status = 'published'";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    if (request.method !== "GET" && request.method !== "HEAD") {
      return json({ error: "method_not_allowed", message: "This public API is read-only." }, 405, { allow: "GET, HEAD" });
    }
    if (path === "/" || path === "/index.html") {
      if (env.ASSETS) return env.ASSETS.fetch(request);
      return new Response("<!doctype html><html><head><meta charset='utf-8'><title>IndraStra NewsML</title></head><body><h1>IndraStra NewsML</h1><p>Structured publishing. Standardized exchange.</p><p>Prototype service. Public API documentation: <a href='/api/v1'>/api/v1</a></p></body></html>", {headers:{ "content-type":"text/html; charset=utf-8" }});
    }
    if (path === "/health") return json({ status: "ok", service: "IndraStra NewsML", version: "0.1.0", database: Boolean(env.DB) });
    if (path === "/api/v1") return json({ service: "IndraStra NewsML API", version: "v1", endpoints: ["/health", "/api/v1/articles", "/api/v1/articles/{id}", "/article/{id}.xml"] });
    if (!env.DB) return json({ error: "database_unavailable" }, 503);
    if (path === "/api/v1/articles") {
      const limit = Math.min(Math.max(Number(url.searchParams.get("limit") || 20), 1), 100);
      const rows = await env.DB.prepare(`SELECT id, uuid, canonical_url, headline, language, publisher, author, published_at, updated_at, content_type FROM articles WHERE ${published} ORDER BY published_at DESC LIMIT ?`).bind(limit).all();
      return json({ items: rows.results || [], count: (rows.results || []).length });
    }
    const articleMatch = path.match(/^\/api\/v1\/articles\/(\d+)$/);
    if (articleMatch) {
      const article = await env.DB.prepare(`SELECT id, uuid, canonical_url, headline, language, publisher, author, published_at, updated_at, content_type, body_html, body_text FROM articles WHERE id = ? AND ${published}`).bind(articleMatch[1]).first();
      return article ? json(article) : json({ error: "not_found" }, 404);
    }
    const xmlMatch = path.match(/^\/article\/(\d+)\.xml$/);
    if (xmlMatch) {
      const a = await env.DB.prepare(`SELECT id, uuid, canonical_url, headline, language, publisher, author, published_at, updated_at, content_type FROM articles WHERE id = ? AND ${published}`).bind(xmlMatch[1]).first();
      if (!a) return json({ error: "not_found" }, 404);
      // This is a NewsML-G2 prototype mapping; conformance validation is not yet enabled.
      const item = `<?xml version="1.0" encoding="UTF-8"?>\n<newsItem xmlns="http://iptc.org/std/NewsML-G2/2.33/" guid="urn:indrastra:newsml:${esc(a.uuid || a.id)}" version="1" standard="NewsML-G2" standardversion="2.33" xml:lang="${esc(a.language || "en")}"><itemMeta><itemClass qcode="ninat:article"/><provider><name>${esc(a.publisher || "IndraStra Global")}</name></provider><versionCreated>${esc(a.updated_at || a.published_at || "")}</versionCreated><firstCreated>${esc(a.published_at || "")}</firstCreated></itemMeta><contentMeta><headline>${esc(a.headline || "")}</headline>${a.author ? `<creator><name>${esc(a.author)}</name></creator>` : ""}<contentType>${esc(a.content_type || "article")}</contentType></contentMeta><link rel="canonical" href="${esc(a.canonical_url || "")}"/></newsItem>`;
      return xml(item);
    }
    return json({ error: "not_found" }, 404);
  }
};
