# EconGraph

An economics diagram editor (IB style) with snapping to grid points, intersections and lines, projects, and backup/restore. Claude chat can draw or change the diagram for you.

The same page runs in two places:

- **As a Claude artifact.** Chat uses each viewer's own Claude account, and graphs save to their Claude account.
- **As a normal website** (Netlify). Graphs save in each visitor's browser; Back up / Restore moves them between devices. Claude chat stays off until you connect an Anthropic API key.

## Files

| Path | What it is |
|---|---|
| `public/index.html` | The whole app (one file) |
| `public/econgraph-icon-1024.png` | App / Dock icon |
| `netlify/functions/claude.mjs` | Serverless function at `/api/claude` that relays chat to the Claude API |
| `supabase/schema.sql` | Database table and privacy rule for sign-in and cloud save |
| `netlify.toml` | Publish `public/`, functions in `netlify/functions` |

## Deploy on Netlify

1. In Netlify: **Add new site → Import an existing project**, then pick this GitHub repo and branch.
2. Leave the build command empty. Netlify reads `netlify.toml` (publish directory `public`) and installs the function's dependency from `package.json`.
3. Deploy. The editor works straight away, and the chat panel says Claude chat isn't connected.

## Turn on Claude chat (optional)

Note: Netlify's **AI Gateway** can add an `ANTHROPIC_API_KEY` to your functions automatically and bill the usage to your Netlify credits. That is why chat stays off until you also set `CLAUDE_CHAT=on`.

1. Get an API key at <https://console.anthropic.com> (**API keys**). It is billed separately from a claude.ai subscription.
2. In Netlify: **Site configuration → Environment variables**, add:

   | Variable | Required | Meaning |
   |---|---|---|
   | `CLAUDE_CHAT` | yes | Set to `on`. Chat stays off without it, even if a key exists. |
   | `ANTHROPIC_API_KEY` | yes | Your key. Every chat message on the site is billed to it. |
   | `CHAT_ACCESS_CODE` | strongly recommended | A code people must type before chatting. Without it, **anyone with the link can spend your key.** |
   | `CLAUDE_MODEL` | no | Default `claude-opus-5-5`. |
   | `CLAUDE_EFFORT` | no | `low`, `medium` (default) or `high`. `low` is faster and cheaper. |

3. Redeploy (**Deploys → Trigger deploy**). Environment variables only take effect on a new deploy.

The key stays on the server. The page only ever talks to `/api/claude`, never to Anthropic directly.

Tip: set a monthly spend limit for the key in the Anthropic Console.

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

The site is about 31 KB compressed, so traffic costs very little (roughly 1 credit per 1,000 visits). Each production deploy costs 15 credits, so batch your changes. Chat requests also use a little function compute.
