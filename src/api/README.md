# HTTP and WebSocket services

[server.ts](server.ts) assembles the service. `auth.ts` and `players.ts` handle identity and player data. `network.ts` uses `@myaiworld/vara/node` for network configuration, read-only status and signature verification. Login challenges and sessions remain in the API. Always verify ownership against the chain.

## Read-only resources

[resources.ts](resources.ts) takes `resourceRoot` from `createServer`. Use a controlled directory without symlinks or arbitrary writes, separate from authentication and private caches. The server admits 16 concurrent reads and returns `503` above that limit.

[resourceFiles.ts](resourceFiles.ts) bounds regular-file reads and verifies catalog ETags, digests, lengths and formats. Pass trusted entry names or descriptors from validated catalogs. Never turn HTTP input directly into filesystem paths.

Use `GET /api/resources/<name>`. Catalogs support conditional requests with ETags. An unconfigured or missing catalog returns `404`. A damaged group catalog returns `503`. A broken group cannot disable another valid group.

| Name | Validation |
| --- | --- |
| `cottage.json` | Legacy [single cottage](https://github.com/BuildAIWorld/assets/blob/main/schemas/README.md). Invalid or missing entries return `404`. |
| `index.json` | [Multiple cottages](https://github.com/BuildAIWorld/assets/blob/main/schemas/README.md#multiple-cottages) using `catalog/2`. |
| `trees.json` | [Tree colors](https://github.com/BuildAIWorld/assets/blob/main/schemas/README.md#tree-colors) for inventory trees. |
| `tree-models.json` | [Tree models and species](https://github.com/BuildAIWorld/assets/blob/main/schemas/README.md#tree-models-and-species). Colors and models cannot authorize one another. |
| `tree-models-v2.json` | [Seasonal trees](https://github.com/BuildAIWorld/assets/blob/main/schemas/README.md#seasons-and-canopy-snow) require `tree-model/2`. Older catalogs keep their own formats. |
| `landscape.json` | [Ground and ore](https://github.com/BuildAIWorld/assets/blob/main/schemas/README.md#ground-and-ore) use distinct decoders selected by entry ID. |
| `mountains.json` | [Mountains](https://github.com/BuildAIWorld/assets/blob/main/schemas/README.md#mountains-and-slope-snow) authorize `mountain/1` only, independently of ground and inventory. |
| `water.json` | [Water styles](https://github.com/BuildAIWorld/assets/blob/main/schemas/README.md#water-ice-and-snow) authorize `water/1` only. Reject the group without `default`. |

For immutable JSON, substitute a SHA-256 digest for the name. Serve a file only while at least one current valid catalog references it and the bytes pass that reference’s checks on this read. Otherwise return `404`. The node neither collects plot weather nor supplies environment overrides.

## Static files

`@fastify/static` negotiates `preCompressed` responses with `Vary: Accept-Encoding`. Scripts, styles and images under `assets/` with Vite’s eight-character fingerprint get one year of immutable caching. HTML, deep-link entry points and unversioned files use `no-cache`. Never place dynamic catalogs or private files in the public build.

[Parent guide](../README.md) · [Contributor instructions](../../AGENTS.md)
