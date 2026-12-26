# World node tests

Run `npm test` from this repository, or `node --import tsx --test test/*.test.ts` after installation. Use isolated data. Chain encoding belongs in SDK tests.

- [Server](server.test.ts) and [login](auth.test.ts) exercise HTTP, origin binding, sessions and player storage. Temporary static sites cover gzip equivalence, refusing gzip, `Vary`, fingerprints, unversioned files, deep links and dynamic catalog cache isolation.
- [Storage](storage.test.ts) checks account isolation, recovery of originals and cache eviction.
- [Resource tests](resources.test.ts) use `sample` and `packer` from `@myaiworld/assets/node` to exercise real packers in temporary directories. They verify conditional reads, write rejection, revision conflicts, malformed catalogs, removed digests, unchanged ETags after failure and isolation across formats.

Cottage cases combine legacy and multi-entry catalogs. Tree tests cover independent palette revisions, invalid input, wrong species, duplicate IDs and same-length corruption. `pack-models.mjs --seasonal` must coexist with earlier models and reject wrong versions or damaged bodies.

`pack-landscape.mjs` covers trees alongside ground and ore, missing ground, swapped roles and stale digests. `pack-mountains.mjs` checks revision increases and separation from ground. `pack-water.mjs` checks conditional reads, removal, revision increases and a missing `default`.

[Parent guide](../README.md) · [Contributor instructions](../AGENTS.md)
