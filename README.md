# Кажи виц

A Macedonian joke card you can open once a day. The interface uses the Next.js shadcn starter, Base UI components, and GSAP for the card reveal.

## Run locally

Use Node.js 24 and pnpm.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open http://localhost:3000. Run `pnpm lint`, `pnpm build`, and `pnpm typecheck` to check the project. The build writes a static preview to `out/`.

## Preview behavior

The daily card follows the Europe/Skopje calendar day. The preview stores openings, votes, and submission drafts in the current browser. Shared links let a recipient reveal a specific joke without using their daily opening. Set `NEXT_PUBLIC_KAZIVIC_PREVIEW=true` when starting or building the app to enable repeat draws for animation testing.

To use the version switcher in local development, run `pnpm preview:build` to build the saved tags and `pnpm preview:serve` in a separate terminal. Open the switcher at `http://localhost:3000` to compare a saved version with the current development preview. Run the build again after adding a saved version.

The [project documents](docs/) cover the planned accounts, moderation, and deployment. The sample cards come from the [joke collection](docs/vicevi-collection.md).
