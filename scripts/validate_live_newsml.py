#!/usr/bin/env python3
"""Check live health and validate a public NewsML-G2 2.36 article against pinned IPTC resources."""
import json
import os
import sys
from urllib.request import Request, urlopen
from lxml import etree

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCHEMA = os.path.join(ROOT, "standards/iptc/newsml-g2/2.36/specification/NewsML-G2_2.36-spec-All-Power.xsd")
CATALOG = os.path.join(ROOT, "standards/iptc/catalog/catalog.IPTC-G2-Standards_42.xml")
BASE_URL = os.environ.get("NEWSML_BASE_URL", "https://newsml.indrastra.com").rstrip("/")
ARTICLE_ID = os.environ.get("NEWSML_ARTICLE_ID", "1")


def fetch(url):
    request = Request(url, headers={"User-Agent": "IndraStra-NewsML-CI/1.0"})
    with urlopen(request, timeout=30) as response:
        return response.status, response.headers, response.read()


health_status, _, health_bytes = fetch(BASE_URL + "/health")
health = json.loads(health_bytes)
if health_status != 200 or health.get("status") != "ok" or health.get("database") != "connected":
    raise SystemExit(f"Production health check failed: {health}")

xml_status, headers, xml_bytes = fetch(f"{BASE_URL}/article/{ARTICLE_ID}.xml")
content_type = headers.get("Content-Type", "")
if xml_status != 200 or not content_type.startswith("application/vnd.iptc.g2.newsitem+xml"):
    raise SystemExit(f"Unexpected live XML response: HTTP {xml_status}, Content-Type={content_type}")

document = etree.fromstring(xml_bytes)
schema = etree.XMLSchema(etree.parse(SCHEMA))
if not schema.validate(document):
    for error in schema.error_log:
        print(error, file=sys.stderr)
    raise SystemExit("Live article failed IPTC NewsML-G2 2.36 Power XSD validation")

namespace = "http://iptc.org/std/nar/2006-10-01/"
if etree.QName(document).namespace != namespace:
    raise SystemExit("Live NewsItem uses the wrong News Architecture namespace")
if document.get("standardversion") != "2.36":
    raise SystemExit("Live NewsItem is not NewsML-G2 2.36")
if document.find(f"{{{namespace}}}itemMeta/{{{namespace}}}itemClass").get("qcode") != "ninat:text":
    raise SystemExit("Live NewsItem has an unexpected itemClass")
if document.find(f"{{{namespace}}}itemMeta/{{{namespace}}}pubStatus").get("qcode") != "stat:usable":
    raise SystemExit("Live NewsItem has an unexpected publication status")

catalog = etree.parse(CATALOG)
aliases = {
    node.get("alias")
    for node in catalog.getroot().iter()
    if isinstance(node.tag, str) and etree.QName(node).localname == "scheme" and node.get("alias")
}
for node in document.iter():
    if not isinstance(node.tag, str):
        continue
    for attribute in ("qcode", "rel", "role", "how", "why", "rendition", "format"):
        value = node.get(attribute)
        if value and ":" in value and value.split(":", 1)[0] not in aliases:
            raise SystemExit(f"Live NewsItem uses unknown Catalog 42 alias: {value}")

print("Production /health: PASS")
print(f"Production /article/{ARTICLE_ID}.xml: PASS")
print("Live NewsML-G2 2.36 Power XSD: PASS")
print("Live IPTC Catalog 42 QCode aliases: PASS")
