<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->


## Versioned preview

When the repository owner uses the command `push` in a prompt, save a new preview
version. Read `preview-versions.json` and check existing remote tags. Append the
next consecutive label, commit the current source and registry, and create the
matching immutable Git tag at that commit. Build the private preview with
`pnpm preview:build`, verify the version routes, and push the branch and new tag
to gh. Publish the output to the existing private Кажи виц Site. Report the
saved label and preview link. Keep earlier tags and their version URLs available.

## Preview widgets

Place new preview and customization widgets at the bottom of the page. Open
their controls on pointer hover, with keyboard and touch access.
