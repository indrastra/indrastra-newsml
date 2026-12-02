#!/usr/bin/env python3
"""Validate generated NewsML-G2 2.36 XML against the pinned IPTC Power XSD and Catalog 42."""
from pathlib import Path
import sys
from lxml import etree

ROOT = Path(__file__).resolve().parents[1]
SCHEMA = ROOT / "standards/iptc/newsml-g2/2.36/specification/NewsML-G2_2.36-spec-All-Power.xsd"
CATALOG = ROOT / "standards/iptc/catalog/catalog.IPTC-G2-Standards_42.xml"

if len(sys.argv) != 2:
    raise SystemExit("Usage: validate_newsml.py <newsitem.xml>")

schema_doc = etree.parse(str(SCHEMA))
schema = etree.XMLSchema(schema_doc)
document = etree.parse(sys.argv[1])

if not schema.validate(document):
    for error in schema.error_log:
        print(error, file=sys.stderr)
    raise SystemExit(1)

catalog = etree.parse(str(CATALOG))
aliases = {
    node.get("alias")
    for node in catalog.getroot().iter()
    if isinstance(node.tag, str) and etree.QName(node).localname == "scheme" and node.get("alias")
}
missing = []
for node in document.getroot().iter():
    if not isinstance(node.tag, str):
        continue
    for attribute in ("qcode", "rel", "role", "how", "why", "rendition", "format"):
        value = node.get(attribute)
        if value and ":" in value:
            alias = value.split(":", 1)[0]
            if alias not in aliases:
                missing.append((etree.QName(node).localname, attribute, value))

if missing:
    for item in missing:
        print(f"Catalog alias missing: element={item[0]} attribute={item[1]} value={item[2]}", file=sys.stderr)
    raise SystemExit(1)

print("NewsML-G2 2.36 Power XSD: PASS")
print("IPTC Catalog 42 QCode aliases: PASS")
