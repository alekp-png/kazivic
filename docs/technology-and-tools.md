# Кажи виц — Technology and tools

## Recommendation

Use **Next.js App Router with React and TypeScript**, **Supabase for PostgreSQL and authentication**, and **Vercel for web hosting**. This is a recommendation for review. The repository does not yet have an application stack. Keep it a single web app maintained by the owner and Codex.

| Option | Fit for Кажи виц |
| --- | --- |
| Next.js | Combines React interactions with server-rendered share pages, per-page metadata, authenticated routes, and server endpoints in the same app. The card animation can stay a small client component. |
| Astro | Can support auth, server routes, and React components. It is a strong fit for a primarily editorial website. The daily draw, archive, ratings, and moderation make this project more of an app. |
| React with Vite | A good fit for the interactive UI. Personalized data, server-enforced draws, authentication, and server-rendered share previews would require additional architectural decisions and services. React is already part of the Next.js option. |

Use TypeScript because card states, visibility, draw results, and points are shared across the UI and server. Use CSS variables and CSS Modules to start. CSS transforms can handle the flip and honor reduced motion. Select additional styling or animation tools after the design references establish a need.

## Data and server behavior

- In PostgreSQL, keep records for jokes and variants, editorial submissions, daily openings, ratings, contribution points, and share links. Track category, tier, content labels, publication status, and attribution separately. Derive repeat counts from openings so retries cannot inflate them.
- Execute the draw on the server. Compute the calendar day with the **Europe/Skopje** time zone, including daylight-saving changes. Use a unique user-and-date constraint and an atomic database operation so concurrent requests or retries produce one daily result. Keep guest handling provisional until its rules are confirmed.
- Store one rating per user and joke. Award points atomically with the first vote, using a unique award entry to make retries and edits safe. Keep reward spending outside the first implementation.
- Use Supabase Auth for Google and email. Email link or code is the suggested starting point. Enforce data access with server authorization and row-level security. Give only the owner access to editorial actions. Keep the share route limited to its published joke and teaser metadata. Handle deleted accounts and removed jokes in both private and public views.
- Keep deployments and migrations in the gh repository. Use environment variables for credentials. Start with strict TypeScript, linting, and gh checks. Cover the daily reset, concurrent draws, repeat counts, and points with targeted tests when implementing those rules.

## Operations and pending choices

- Use Vercel preview deployments for review and evaluate the hosting and database plans against expected usage, email delivery, backup and restore, and current terms for adult humor before opening the site to the public. The owner will handle the .mk domain and hosting accounts.
- Use storage for recordings and original laugh clips if the audio experiment moves forward. Start with basic event tracking for openings, repeats, archive rereads, shares, votes, and editorial approvals. Select a provider and retention policy later.
- Decide the adult entry experience, guest-to-account behavior, email delivery, draw weighting, and what happens to published contributed jokes when their submitter deletes an account. Remove the user's associated activity as agreed.
- Keep comments, category leaderboards, the reward system, and extensive voice recording as later decisions. A mobile app is outside the planned web-only scope.

## Official documentation

- [Next.js App Router](https://nextjs.org/docs/app)
- [Astro on-demand rendering](https://docs.astro.build/en/guides/on-demand-rendering/)
- [Vite guide](https://vite.dev/guide/)
- [Supabase Auth](https://supabase.com/docs/guides/auth)
- [Supabase row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Vercel Next.js deployments](https://vercel.com/docs/frameworks/full-stack/nextjs)
