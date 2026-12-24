# Dhruv Barochiya — Personal Site

Pure Node.js zero-framework static site generating plain HTML, CSS, minimal vanilla JS, RSS, and sitemap.

## Quick Start

Requires Node.js >= 20.9. Zero required dependencies (`sharp` is optional for automatic WebP image resizing into `public/`).

```bash
npm run build   # Builds static site into public/
npm run studio  # Starts local-only WYSIWYG editor at http://127.0.0.1:9999/__studio/
npm run dev     # Builds and serves locally at http://127.0.0.1:9999/
npm run clean   # Removes public/ and .cache/
```

## How to Update Content

* **Add a new local blog post or observation:**
  ```bash
  npm run new-post -- "Post Title" --type article
  npm run new-post -- "Quick Note" --type observation
  ```
  Edit `content/posts/<slug>/index.md`, set `published: true`, and run `npm run build`.
* **Add or edit a tool / build:** Add an entry to [data/builds.json](data/builds.json).
* **Substack posts (manual + bi-weekly fallback):** Click **Sync Substack RSS** inside Local Studio (or run `npm run sync-substack`) anytime you publish. As a fallback, `.github/workflows/ci.yml` checks `https://dbarochiya.substack.com/api/v1/archive` on the 1st and 15th of each month (or via manual `workflow_dispatch`) and triggers `NETLIFY_BUILD_HOOK` **only** when `data/writing.json` changes — zero wasted Netlify builds. Falls back safely to existing [data/writing.json](data/writing.json) if offline.
* **Manual external links:** Add any non-Substack link directly to [data/writing.json](data/writing.json) with `when`, `badge`, `title`, `summary`, `url`, and `tags` (items without an `id` starting with `substack-` are preserved during sync).
* **Update bio, background, focus, principles, stack, or social links:** Edit [data/site.json](data/site.json).
