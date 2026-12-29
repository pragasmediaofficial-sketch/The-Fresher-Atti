# Route and SEO notes

- The public homepage is the primary indexable landing page.
- `/admin` is intentionally marked `noindex, nofollow`; keep it out of the sitemap.
- `public/robots.txt` points crawlers to `https://thefresheratti.in/sitemap.xml`.
- `public/sitemap.xml` currently lists the homepage only because it is the only public route.
- Homepage title, description, canonical, Open Graph/Twitter metadata and JSON-LD are in `src/routes/index.tsx`.
- Keep the JSON-LD event information aligned with the event details edited in the admin panel. The structured data reads the current public site content.
- Update the Open Graph artwork at `public/og-image.jpg` if the brand/event visual identity changes.
