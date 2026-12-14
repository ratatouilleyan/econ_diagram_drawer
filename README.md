# EconGraph

An economics diagram editor (IB style) with snapping to grid points, intersections and lines, projects, and backup/restore. Claude chat can draw or change the diagram for you.

The same page runs in two places:

- **As a Claude artifact.** Chat uses each viewer's own Claude account, and graphs save to their Claude account.
- **As a normal website** (Netlify). Graphs save in the browser, or in an account after signing in. Claude chat works when a visitor adds their own Anthropic API key, or they can hide the panel.

## Files

| Path | What it is |
|---|---|
| `public/index.html` | The whole app (one file) |
| `public/econgraph-icon-1024.png` | App / Dock icon |
| `supabase/schema.sql` | Database table and privacy rule for sign-in and cloud save |
| `netlify.toml` | Publish `public/` (no build step, no functions) |

## Deploy on Netlify

1. In Netlify: **Add new site → Import an existing project**, then pick this GitHub repo and branch.
2. Leave the build command empty. Netlify reads `netlify.toml` (publish directory `public`).
3. Deploy.

## Claude chat on the website

There is no server and no shared key. Each person who wants chat pastes their **own Anthropic API key** into the Claude panel:

- The key is saved only in that browser (localStorage) and sent only to `api.anthropic.com`, directly from the browser.
- Messages are billed to that person's Anthropic account, never to you or your Netlify credits.
- **API key** at the top of the panel replaces or removes the key.
- **Hide** closes the panel; the **Claude** button in the top bar brings it back. The choice is remembered.

Keys come from <https://console.anthropic.com/settings/keys>. Don't add a key on a shared computer.

## Sign-in and cloud save (Supabase, optional)

Without this, the website saves graphs in each visitor's browser only.

1. In Supabase, open **SQL Editor → New query**, paste `supabase/schema.sql`, and click **Run**.
2. **Authentication → URL Configuration**: set **Site URL** to your Netlify address (e.g. `https://your-site.netlify.app`) and add the same address to **Redirect URLs**.
3. **Authentication → Sign In / Providers**: make sure **Email** is enabled.
4. **Project Settings → API Keys**: copy the **publishable** key (or the legacy **anon** key). It goes in `SUPA_KEY` in the login section of `public/index.html` (already filled in for this project). This key is meant to be public; never put the `service_role` / secret key in the page.
5. Deploy.

People click **Sign in** on the home page, type their email, and open the link it sends **in the same browser**. Their graphs then sync to any device they sign in on. Graphs already in the browser are uploaded the first time they sign in.

Supabase's built-in email sender is rate-limited and meant for testing. If many people sign up, add your own SMTP sender under **Authentication → Emails**. Free Supabase projects pause after about a week without use; restore them from the dashboard.

## Netlify usage

The site is about 31 KB compressed, so traffic costs very little (roughly 1 credit per 1,000 visits). Each production deploy costs 15 credits, so batch your changes.
