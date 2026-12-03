import test from "node:test";
import assert from "node:assert/strict";
import {
  assertForwardCursor,\n  decodeArticleCursor,\n  encodeArticleCursor,
  buildHealthPayload,
  extractNextPageURL,
  generateNewsMLG2,
  getStartIndex
} from "../src/index.js";

const current = "https://www.blogger.com/feeds/1461303524738926686/posts/default?alt=atom&start-index=3001&max-results=100";

test("extracts the next Atom link and decodes XML entities", () => {
  const feed = `<feed xmlns="http://www.w3.org/2005/Atom">
    <link rel='previous' href='https://www.blogger.com/feeds/1461303524738926686/posts/default?alt=atom&amp;start-index=2901&amp;max-results=100'/>
    <link rel='next' type='application/atom+xml' href='https://www.blogger.com/feeds/1461303524738926686/posts/default?alt=atom&amp;start-index=3101&amp;max-results=100'/>
  </feed>`;
  assert.equal(
    extractNextPageURL(feed, current),
    "https://www.blogger.com/feeds/1461303524738926686/posts/default?alt=atom&start-index=3101&max-results=100"
  );
});

test("returns null when the feed has no next page", () => {
  assert.equal(extractNextPageURL("<feed></feed>", current), null);
});

test("reads start-index from a feed URL", () => {
  assert.equal(getStartIndex(current), 3001);
  assert.equal(getStartIndex("https://www.indrastra.com/feeds/posts/default?alt=atom"), null);
});

test("accepts the exact next Blogger page and entry-count increment", () => {
  assert.equal(assertForwardCursor(current, current.replace("3001", "3101"), 100), true);
});

test("rejects a forward cursor that skips a page", () => {
  assert.throws(
    () => assertForwardCursor(current, current.replace("3001", "3201"), 100),
    /skipped or repeated entries/
  );
});

test("rejects repeated or regressed cursors", () => {
  assert.throws(() => assertForwardCursor(current, current), /did not advance/);
  assert.throws(() => assertForwardCursor(current, current.replace("3001", "2901")), /did not advance/);
});

test("rejects a pagination link that changes feed identity", () => {
  assert.throws(
    () => assertForwardCursor(current, "https://attacker.example/feeds/posts/default?start-index=3101"),
    /Rejected unexpected Blogger pagination URL/
  );
});

test("generates NewsML-G2 2.36 XML with stable identity, versioning and escaped text", () => {
  const output = generateNewsMLG2({
    id: 42,
    uuid: "a1b2c3d4-e5f6-4789-8abc-1234567890ab",
    headline: "Trade & technology <outlook>",
    author: "A. Writer & Co.",
    publisher: "IndraStra Global & Labs",
    language: "en",
    published_at: "2026-12-01T10:00:00Z",
    updated_at: "2026-12-02T10:00:00Z",
    version_number: 3,
    body_text: "A <sample> & body.\u0001"
  });
  assert.match(output, /http:\/\/iptc\.org\/std\/nar\/2006-10-01\//);
  assert.match(output, /standardversion="2\.36"/);
  assert.match(output, /conformance="power"/);
  assert.match(output, /version="3"/);
  assert.match(output, /catalog\.IPTC-G2-Standards_42\.xml/);
  assert.match(output, /qcode="ninat:text"/);
  assert.match(output, /qcode="stat:usable"/);
  assert.match(output, /IndraStra Global &amp; Labs/);
  assert.doesNotMatch(output, /\u0001/);
  assert.match(output, /Trade &amp; technology &lt;outlook&gt;/);
  assert.match(output, /A &lt;sample&gt; &amp; body\./);
  assert.doesNotMatch(output, /NewsML-G2\/2\.33|standardversion="2\.33"/);
});

test("health payload exposes safe ingestion progress without error details", () => {
  const payload = buildHealthPayload(
    {
      next_url: "https://www.blogger.com/feeds/1461303524738926686/posts/default?alt=atom&start-index=3101&max-results=25",
      backfill_complete: 0
    },
    {
      id: 294,
      status: "completed",
      started_at: "2026-12-02T14:55:40Z",
      completed_at: "2026-12-02T14:56:58Z",
      records_seen: 25,
      records_created: 0,
      records_updated: 0
    },
    Date.parse("2026-12-02T15:00:00Z")
  );
  assert.equal(payload.status, "ok");
  assert.equal(payload.database, "connected");
  assert.equal(payload.ingestion.mode, "backfill");
  assert.equal(payload.ingestion.nextStartIndex, 3101);
  assert.equal(payload.ingestion.lastRun.id, 294);
  assert.equal(payload.ingestion.lastRun.recordsSeen, 25);
  assert.equal(payload.ingestion.lastRun.stale, false);
  assert.equal("error_message" in payload.ingestion.lastRun, false);
});

test("health payload degrades when the latest ingestion run failed", () => {
  const payload = buildHealthPayload({ next_url: null, backfill_complete: 1 }, { status: "failed" });
  assert.equal(payload.status, "degraded");
  assert.equal(payload.ingestion.mode, "incremental");
  assert.equal(payload.ingestion.backfillComplete, true);
});

test("health payload degrades when a running ingestion exceeds ten minutes", () => {
  const started = Date.parse("2026-12-02T15:00:00Z");
  const payload = buildHealthPayload(
    { next_url: "https://www.blogger.com/feeds/1461303524738926686/posts/default?start-index=3301", backfill_complete: 0 },
    { id: 297, status: "running", started_at: "2026-12-02T15:00:00Z" },
    started + 11 * 60 * 1000
  );
  assert.equal(payload.status, "degraded");
  assert.equal(payload.ingestion.lastRun.stale, true);
  assert.equal(payload.ingestion.lastRun.ageSeconds, 660);
});

test("article cursors round-trip timestamp and numeric ID", () => {
  const token = encodeArticleCursor("2026-12-03 14:51:07", 5037);
  assert.deepEqual(decodeArticleCursor(token), { createdAt: "2026-12-03 14:51:07", id: 5037 });
});
test("article cursor decoder rejects malformed and invalid payloads", () => {
  assert.equal(decodeArticleCursor("not-a-cursor"), null);
  assert.equal(decodeArticleCursor("!".repeat(20)), null);
  assert.equal(decodeArticleCursor("a".repeat(513)), null);
  const invalid = btoa(JSON.stringify({ createdAt: "not-a-date", id: 1 })).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  assert.equal(decodeArticleCursor(invalid), null);
  const invalidId = btoa(JSON.stringify({ createdAt: "2026-12-03T00:00:00Z", id: 0 })).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  assert.equal(decodeArticleCursor(invalidId), null);
});
