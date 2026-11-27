# Кажи виц

A Macedonian joke card you can open once a day. The current build is an interactive design preview.

## Run locally

Use Node.js 20.9 or later.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. Use `npm run build` to generate the static preview in `out/` and `npm run typecheck` to check TypeScript.

## Preview behavior

The sample draw uses the Europe/Skopje calendar day. Openings, votes, points, and the submission draft are stored in the browser. Shared joke pages have teaser metadata and let recipients open that joke without using their daily draw. Sample jokes ship with the preview.

The production plan uses Supabase for account access, server-enforced draws, the personal archive, voting, and the editorial queue. See the [project docs](docs/technology-and-tools.md) for the stack and pending decisions.
