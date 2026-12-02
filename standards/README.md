# Standards resources

This directory contains version-pinned IPTC resources used by the NewsML-G2 generator and CI validator.

## IPTC NewsML-G2 2.36

- Power schema: `iptc/newsml-g2/2.36/specification/NewsML-G2_2.36-spec-All-Power.xsd`
- XML namespace dependency: `iptc/newsml-g2/2.36/specification/xml.xsd`
- Catalog: `iptc/catalog/catalog.IPTC-G2-Standards_42.xml`

Official source URLs:

- https://www.iptc.org/std/NewsML-G2/2.36/specification/NewsML-G2_2.36-spec-All-Power.xsd
- https://www.iptc.org/std/NewsML-G2/2.36/specification/xml.xsd
- https://iptc.org/std/catalog/catalog.IPTC-G2-Standards_42.xml

The Power schema imports `xml.xsd` by relative path. Both files are therefore stored together in the versioned specification directory so schema validation is deterministic and does not depend on an external network request.

The IPTC NewsML-G2 2.36 specification and schema are published under Creative Commons Attribution 4.0. The IPTC Catalog is provided by IPTC as an official controlled-vocabulary resource. These files are retained unmodified; retain their source attribution and license notices when redistributing them.

## Validation

Run:

```sh
npm test
npm run test:xml
```

The XML validation script checks the generated document against the pinned 2.36 Power XSD and checks that QCode aliases used by the document are declared in Catalog 42.

Do not change the versioned source resources in place. A future IPTC release should be added in a new versioned directory with its own schema, dependencies, catalog and tests.
