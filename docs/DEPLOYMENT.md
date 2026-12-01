# Deployment and operations

## Cloudflare

Worker name: `indrastra-newsml`  
Custom domain: `newsml.indrastra.com`  
D1 database: `indrastra-newsml`  
Runtime: Cloudflare Workers  
D1 binding name: `DB`

The Worker is deployed via the Cloudflare API. The repository's `wrangler.toml` records the Worker entrypoint and D1 binding.

## Current deployed routes

- `/` — project landing page (HTML embedded in Worker build)
- `/health` — health JSON
- `/api/v1` — endpoint discovery
- `/api/v1/articles` — published articles
- `/api/v1/articles/{id}` — article detail
- `/article/{id}.xml` — NewsML-G2 prototype XML

## Deployment cautions

1. Never apply the original schema as a destructive reset. The D1 database was inspected and its current schema is preserved.
2. Use incremental SQL migrations only.
3. Keep public routes read-only. Add ingestion/write routes only after authentication and authorization design is complete.
4. XML output must not be described as IPTC schema-valid until tests validate it against official IPTC schemas.
5. Verify the public hostname and TLS from an external client after deployments; the current available verification method could not retrieve the service.
