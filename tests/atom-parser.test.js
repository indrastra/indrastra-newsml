import test from "node:test";
import assert from "node:assert/strict";
import { atomEntries, stripHtml, esc } from "../src/index.js";

const feed = `<?xml version="1.0"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <id>tag:blogger.com,1999:blog-1</id>
  <link rel="self" href="https://www.blogger.com/feeds/1/posts/default?start-index=1"/>
  <link rel="next" href="https://www.blogger.com/feeds/1/posts/default?start-index=2"/>
  <entry>
    <id>tag:blogger.com,1999:blog-1.post-101</id>
    <title type="text">A &amp; B</title>
    <published>2026-01-02T03:04:05Z</published>
    <updated>2026-01-03T03:04:05Z</updated>
    <author><name>Editor</name></author>
    <link rel="alternate" type="text/html" href="https://www.indrastra.com/2026/01/a-b.html"/>
    <content type="html"><![CDATA[<p>Alpha &amp; beta</p>]]></content>
  </entry>
  <entry>
    <id>tag:blogger.com,1999:blog-1.post-102</id>
    <title>Second</title>
    <published>2026-01-04T00:00:00Z</published>
    <link rel="alternate" href="https://www.indrastra.com/2026/01/second.html"/>
    <summary type="html">&lt;p&gt;Summary&lt;/p&gt;</summary>
  </entry>
</feed>`;

test("parses Atom entries without confusing feed pagination links for entry links", () => {
  const entries = atomEntries(feed);
  assert.equal(entries.length, 2);
  assert.equal(entries[0].sourceId, "tag:blogger.com,1999:blog-1.post-101");
  assert.equal(entries[0].title, "A & B");
  assert.equal(entries[0].author, "Editor");
  assert.equal(entries[0].url, "https://www.indrastra.com/2026/01/a-b.html");
  assert.match(entries[0].bodyHtml, /Alpha &amp; beta/);
  assert.equal(entries[1].url, "https://www.indrastra.com/2026/01/second.html");
});

test("ignores entries missing a source ID, title or canonical alternate URL", () => {
  const invalid = `<feed>
    <entry><id>id-1</id><title>Missing URL</title></entry>
    <entry><title>Missing ID</title><link rel="alternate" href="https://www.indrastra.com/a"/></entry>
    <entry><id>id-3</id><title>Valid</title><link rel="alternate" href="https://www.indrastra.com/c"/></entry>
  </feed>`;
  assert.equal(atomEntries(invalid).length, 1);
});

test("strips markup and normalizes whitespace for searchable text", () => {
  assert.equal(stripHtml("<p>Hello <b>NewsML</b></p><script>bad()</script>  world"), "Hello NewsML world");
});

test("escapes XML text and attribute characters", () => {
  assert.equal(esc(`A & B < "C"`), "A &amp; B &lt; &quot;C&quot;");
});
