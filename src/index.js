/**
 * IndraStra NewsML Worker
 * Public read-only API prototype. Write operations are intentionally disabled.
 */
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data, null, 2), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers }
});
const xml = (body, status = 200) => new Response(body, {
  status,
  headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "no-store" }
});
const escapeXml = (s = "") => String(s).replace(/[<>&'"]/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" }[c]));

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    if (request.method !== "GET" && request.method !== "HEAD") {
      return json({ error: "method_not_allowed", message: "Public endpoints are read-only." }, 405, { allow: "GET, HEAD" });
    }
    if (path === "/" || path === "/index.html") {
      return env.ASSETS?.fetch(request) ?? new Response("IndraStra NewsML", { headers: { "content-type": "text/plain" } });
    }
    if (path === "/health") return json({ status: "ok", service: "IndraStra NewsML", version: "0.1.0", database: Boolean(env.DB) });
    if (path === "/api/v1") return json({ service: "IndraStra NewsML API", version: "v1", endpoints: ["/health", "/api/v1/articles", "/api/v1/articles/{id}", "/article/{id}.xml"] });
    if (path === "/api/v1/articles") {
      if (!env.DB) return json({ error: "database_unavailable" }, 503);
      const limit = Math.min(Math.max(Number(url.searchParams.get("limit") || 20), 1), 100);
      const rows = await env.DB.prepare("SELECT public_id, title, canonical_url, publication_date, updated_at, status FROM articles WHERE status = 'published' ORDER BY publication_date DESC LIMIT ?").bind(limit).all();
      return json({ items: rows.results || [], count: (rows.results || []).length });
    }
    const articleMatch = path.match(/^\/api\/v1\/articles\/(\d+)$/);
    if (articleMatch) {
      if (!env.DB) return json({ error: "database_unavailable" }, 503);
      const article = await env.DB.prepare("SELECT public_id, title, subtitle, summary, body_html, canonical_url, publication_date, updated_at, language, source_name, source_id, authors_json, subjects_json FROM articles WHERE public_id = ? AND status = 'published'").bind(articleMatch[1]).first();
      return article ? json(article) : json({ error: "not_found" }, 404);
    }
    const xmlMatch = path.match(/^\/article\/(\d+)\.xml$/);
    if (xmlMatch) {
      if (!env.DB) return json({ error: "database_unavailable" }, 503);
      const a = await env.DB.prepare("SELECT public_id, title, subtitle, summary, canonical_url, publication_date, updated_at, language, source_name FROM articles WHERE public_id = ? AND status = 'published'").bind(xmlMatch[1]).first();
      if (!a) return json({ error: "not_found" }, 404);
      // Prototype XML output: NewsML-G2 mapping is a work-in-progress and must not be presented as schema validated.
      const out = `<?xml version="1.0" encoding="UTF-8"?>\n<newsItem xmlns="http://iptc.org/std/NewsML-G2/2.33/" guid="urn:indrastra:newsml:${escapeXml(a.public_id)}" version="1" standard="NewsML-G2" standardversion="2.33" xml:lang="${escapeXml(a.language || "en")}"><itemMeta><itemClass qcode="ninat:article"/><provider><name>${escapeXml(a.source_name || "IndraStra")}</name></provider><versionCreated>${escapeXml(a.updated_at || a.publication_date || "")}</versionCreated><firstCreated>${escapeXml(a.publication_date || "")}</firstCreated></itemMeta><contentMeta><headline>${escapeXml(a.title)}</headline>${a.subtitle ? `<subHeadline>${escapeXml(a.subtitle)}</subHeadline>` : ""}${a.summary ? `<description>${escapeXml(a.summary)}</description>` : ""}</contentMeta><link rel="canonical" href="${escapeXml(a.canonical_url || "")}"/></newsItem>`;
      return xml(out);
    }
    return json({ error: "not_found" }, 404);
  }
};
