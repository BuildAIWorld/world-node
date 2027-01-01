# My AI World · World Node

The world node serves the game API, verifies wallet signatures through `@myaiworld/vara/node` and manages player sessions. The chain determines account and asset ownership. The server never holds player wallet keys.

## Local setup

Use Node.js 24.18.0 and npm 11.16.0. The node installs the same exact npm versions of Assets, Vara, Game Core and Protocol as Web. Vara 11.0.0 uses the network-only `/node` entry here. Registry selection and plot queries stay with the game and Council clients. No sibling repositories or local package archives are needed. The node uses the network and identity APIs of Vara 11.0.0 with Game Core 0.10.0 installed alongside it. The SDK normalizes SS58 aliases and AccountId32 Hex through varaIdentity before session lookup. Local DEV shares the loopback RPC on port 9944 with Web and Council. Exploration and purchase limits belong to the world contract and its game clients. No world selection, browser export condition or session migration is required.

```sh
npm ci --ignore-scripts
npm run check
```

Run `npm run dev` for development or `npm run build` for a production build. Run `npm start` after building. Check [service health](http://127.0.0.1:3001/api/health) and [the connected network](http://127.0.0.1:3001/api/networks/vara) separately.

## Configuration and storage

| Setting | Purpose |
| --- | --- |
| `HOST`, `PORT` | The [server](src/index.ts) listens on `127.0.0.1:3001` by default. |
| `APP_ORIGIN` | Expected origin for login requests. |
| `WEB_DIST` | Public Web build only. Serve original and precompressed files together. Only [fingerprinted assets](https://github.com/BuildAIWorld/web/blob/main/README.md#production-delivery) get long cache lifetimes. |
| `OFFICIAL_RESOURCES` | Optional absolute path to a dedicated local directory of [official packs](https://github.com/BuildAIWorld/assets/blob/main/schemas/README.md). Keep it outside the static site. |

The [API](src/api/README.md) provides health, atlas, network, login and session routes. `/ws` broadcasts the connection count. Each environment uses PGlite under `.local/<environment>/postgres/`. Single-use challenges stay in memory. Instances do not share sessions.

Both source and compiled servers use the `@myaiworld/assets/schemas` validators from the same 1.3.1 npm package as Web for catalogs, cottages, trees, ground, ore, mountains and water. Callers supply separate roots for [private originals](src/accounts/README.md) and [public caches](src/public/README.md). Neither is mounted as an HTTP route. Cache eviction must leave originals intact. Never publish `.local`, keys or private designs.

[Source guide](src/README.md) · [Tests](test/README.md)

[Project hub](https://github.com/BuildAIWorld/my-ai-world) · [Contributor instructions](AGENTS.md) · [License](LICENSE) · GPL-3.0-or-later WITH Classpath-exception-2.0
