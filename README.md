# The Fresher Atti

Independent TanStack Start + React + Tailwind CSS + Supabase site for **The Fresher Atti**, ready to deploy anywhere with a free custom domain.

## 1. Connect your own Supabase project

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in your Supabase dashboard, paste the contents of `supabase/setup.sql`, and run it.
3. Add your admin email so `/admin` recognizes you:
   ```sql
   insert into public.admin_emails (email)
   values ('your-email@example.com')
   on conflict do nothing;
   ```
4. In Supabase **Project Settings → API**, copy your **Project URL** and **anon / publishable key**.
5. Put them in `.env` (copy from `.env.example`):
   ```env
   VITE_SUPABASE_URL="https://your-project-ref.supabase.co"
   VITE_SUPABASE_PUBLISHABLE_KEY="your-supabase-anon-or-publishable-key"
   ```
6. Open `/admin` (or press `Ctrl+Shift+A` / `Cmd+Shift+A` or visit `/#admin-atti`), click **"First time here? Create your password"**, confirm your email, and sign in.
   *(Tip: in Supabase **Authentication → URL Configuration**, add your production domain to **Site URL** and **Redirect URLs**, e.g. `https://yourdomain.com/admin`.)*

## 2. Local development

```sh
npm install
npm run dev
```

Useful scripts:
- `npm run dev` — start local dev server on `http://localhost:8080`
- `npm run build` — build for production (Nitro auto-detects Vercel, Netlify, Cloudflare, or Node)
- `npm run preview` — preview the production build locally
- `npm test` — run unit tests
- `npm run lint` — run ESLint

## 3. Deploy for free with a custom domain

Because this project uses standard Vite + TanStack Start + Nitro (with zero Lovable dependencies), you can connect a custom domain for **$0/month** on any of these platforms:

- **Vercel (Recommended — easiest setup & free custom domain):**
  1. Push this repo to GitHub.
  2. Import the repo at [vercel.com](https://vercel.com) (Framework preset: Vite / Other; Build command: `npm run build`).
  3. Add environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
  4. Go to **Project Settings → Domains** and add your custom domain for free (automatic HTTPS).

- **Cloudflare Pages / Workers (Free custom domain + global edge):**
  1. Push this repo to GitHub and connect it to Cloudflare Pages/Workers, or build with `NITRO_PRESET=cloudflare_module npm run build`.
  2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in Environment Variables.
  3. Attach your custom domain in the Cloudflare dashboard for free.

- **Netlify (Free custom domain):**
  1. Push to GitHub and import at [netlify.com](https://netlify.com) (`npm run build`).
  2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
  3. Add your custom domain under **Domain management** for free.
