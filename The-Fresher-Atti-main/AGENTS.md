## Project rules
- All public page content renders from the single `SiteContent` object (`src/lib/site-content.ts`: defaults merged with the `site_content` row); add new editable content there, not as hard-coded copy. Why: the hidden editor (`/admin` or `#admin-atti`) must be able to change everything.
- Editor-uploaded images live in the private `site-media` bucket and are served through `/api/public/media/*`, which reads with the publishable/anon key under an anon read policy, never the service role key. Why: the site must run without requiring a service role secret.
- Editing rights come from `user_roles` via `claim_admin_role()` and the `admin_emails` allowlist; never check them in the browser only. Why: RLS is the real gate.
