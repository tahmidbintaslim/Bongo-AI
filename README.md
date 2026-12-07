# Bongo AI

Bongo AI is an AI tutor for coaching centres in Bangladesh. A centre uploads its own notes, and its students ask questions that are answered from those notes, in Bangla or English. The centre owner buys it; students use it.

## Where things run

| What | Where | Code |
| --- | --- | --- |
| **Live pilot** (student page per centre, owner dashboard) | `https://shikhbo-ai.vercel.app/c/<centre-slug>`, for example the [demo centre](https://shikhbo-ai.vercel.app/c/demo-coaching) | [Shikhbo-AI](https://github.com/tahmidbintaslim/Shikhbo-AI), not this repo. Supabase edge function `shikhbo-api` (`centre_*` operations), answers from Cloudflare Workers AI, search with `bge-m3` embeddings. |
| **Landing page** with the pilot request form | [bongo-ai-orcin.vercel.app](https://bongo-ai-orcin.vercel.app) | This repo, `apps/web` |
| Pilot requests | Posted by the form to `https://shikhbo-ai.vercel.app/api/pilot`, stored in Supabase table `shikhbo.pilot_requests` | Shikhbo-AI |

## What is in this repo

Only the landing page is deployed. Everything else is an earlier prototype that has never been deployed.

| Path | State |
| --- | --- |
| `apps/web` | **Deployed.** Static React page for centre owners, Bangla by default with an English switch, light and dark theme. "Request a pilot" scrolls to a form (name, centre, phone, optional city). "Try the demo centre" links to the live pilot. All screens and numbers on the page are marked as sample data. Built by [`vercel.json`](vercel.json). |
| `packages/i18n` | Used. bn-BD and en-US strings for the landing page. |
| `packages/shared` | Zod schemas and types. Not imported by any service. |
| `packages/ui-components` | React Native `Button`, `Card`, `Input`. Not used by the landing page. |
| `apps/backend/ai-service` | Prototype. Sends a tutor prompt to OpenAI or Cohere, but search returns two hardcoded documents for every query. |
| `apps/backend/auth-service` | Stub. Register, login, refresh and logout return `501 Not Implemented`; there is no user store. |
| `apps/backend/content-service`, `analytics-service` | Prototype. CRUD held in process memory. |
| `apps/backend/api-gateway` | Prototype. Proxied POST and PUT requests hang. |
| `apps/mobile` | Scaffold. Two placeholder screens, no `android/` or `ios/` project. |
| `apps/desktop` | Scaffold. Electron shell; the production build loads the wrong path. |
| `docker-compose.yml`, `infrastructure/terraform` | Not used. The service images do not build, and the Terraform defines no compute. |

The backend services build and their tests pass in CI, but none of them is deployed or used by the pilot. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) to run them locally and [docs/API.md](docs/API.md) for their endpoints.

## Run the landing page locally

Requirements: Node.js 22 (CI uses 22) and Yarn 1.22.

```bash
git clone https://github.com/tahmidbintaslim/Bongo-AI.git
cd Bongo-AI
yarn install --frozen-lockfile
yarn workspace @bongo-ai/i18n build   # the page reads its strings from packages/i18n/dist
yarn web                              # dev server, http://localhost:3000
```

Other commands:

```bash
yarn workspace @bongo-ai/web build    # production build into apps/web/dist (what Vercel runs)
yarn workspace @bongo-ai/web test     # jest
yarn workspace @bongo-ai/web lint
```

The form in a local build posts to the real pilot API, so test submissions land in the production table.

## Documentation

- [Architecture](docs/ARCHITECTURE.md): the prototype services, how to run them, known issues.
- [API](docs/API.md): prototype service endpoints.
- [Security](SECURITY.md): how to report a problem.
- [Contributing](CONTRIBUTING.md)

## License

MIT. See [LICENSE](LICENSE).
