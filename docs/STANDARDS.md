# NewsML-G2 Standards Implementation Decision

## Target release

**Target NewsML-G2 version: 2.36 (IPTC release, October 2026).**

The project will target the latest IPTC NewsML-G2 release rather than freezing to an older version. The implementation should pin the schema bundle and catalog versions locally for reproducible validation and should not depend on fetching IPTC resources during each request.

## Required local resources

- NewsML-G2 2.36 schema bundle (prefer All-Power unless project scope is deliberately limited to Core)
- IPTC catalog version 42, aligned with the 2.36 release
- Required schema dependencies and catalog files
- A local validation workflow/test fixture

## Implementation principles

1. Pin a release/version for the generated XML; avoid unversioned remote schema references in tests.
2. Keep official IPTC schemas and catalog resources in a documented standards directory, subject to repository licensing and attribution requirements.
3. Validate generated NewsItem documents against the selected schema before declaring conformance.
4. Resolve controlled vocabulary QCodes through catalog mappings. Avoid inventing NewsCodes.
5. Cache IPTC resources locally. Do not make runtime article/API availability depend on IPTC-hosted resources.
6. Add schema-validation tests and at least one golden sample XML fixture.
7. Keep the XML generator separated from API route logic so mappings can be tested independently.

## Reference sources

- IPTC NewsML-G2 2.36 specification and schema directory: https://www.iptc.org/std/NewsML-G2/2.36/specification/
- IPTC NewsML-G2 documentation: https://www.iptc.org/std/NewsML-G2/2.36/documentation/
- IPTC NewsML-G2 Guidelines: https://www.iptc.org/std/NewsML-G2/guidelines/
- IPTC catalog page: https://iptc.org/standards/newsml-g2/iptc-catalog/

The IPTC NewsML-G2 2.36 release was approved in October 2026 and includes the current specification, XML schema files, examples and catalog version 42 references.
