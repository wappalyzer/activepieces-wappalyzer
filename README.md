# Wappalyzer for Activepieces

Use the [Wappalyzer API](https://www.wappalyzer.com/docs/api/v3) to enrich a lead in an Activepieces flow.

## Install

Download the .tgz from the [latest release](https://github.com/wappalyzer/activepieces-wappalyzer/releases/latest) and upload it as a custom piece on an Activepieces instance with custom pieces enabled. This is an independently distributed integration.

Create a Wappalyzer connection with the public key `sandbox_example` to try the examples below. Switch to your own API v3 key for real data. Live requests can spend [credits](https://www.wappalyzer.com/docs/api/v3/credits).

| Action | Example input | Output to map |
| --- | --- | --- |
| Resolve Company | Example Store | `match.host` if a match exists |
| Look Up Website | store.example | `items[0].technologies` |
| Verify Email | sales@store.example | `items[0].status` |

Each action returns the full JSON response. Skip the lookup when the company has no match. For safe retries, map a stable, unique idempotency key for each action and record. Reuse it only for the same request.

## Development

Use Node.js 22. Run `npm ci`, `npm test` and `npm pack` to build and test the archive locally. Tests make no external requests.
