# RemakeLive Pages proxy

The Cloudflare Worker `remakelive-pages-proxy` serves `remakelive.stream`.
The root sends visitors to [RemakeLive Studio](https://remakelive.stream/studio/).
The site advertises its sitemap at [robots.txt](https://remakelive.stream/robots.txt).
The root `/sitemap.xml` also serves the same XML directly for crawlers that probe the standard path.

Pages under `/TikTools-app/` and `/remakelive-studio/` redirect permanently to
their counterparts under `/studio/`. Released desktop clients still receive their update
manifests directly from the legacy upstream at `/TikTools-app/updates/`.
Previously opened pages can still fetch their versioned assets and page data
from the original snapshot. Studio API and ownership URLs stay reachable at
the repository path. Sitemap URLs follow the public path.
Other allowed projects keep their GitHub Pages paths.

The proxy accepts GET and HEAD requests for the configured projects on
`https://remakelive.github.io`. It strips visitor cookies and authorization
headers. Unknown projects return 404.

Run `node --test tests/pages-proxy.test.mjs` from the repository root.
After deployment, check the six project homepages, the Studio demo, the sitemap
and a published update manifest through the custom domain.

The public `/studio/` path maps to the existing `/remakelive-studio/` Pages project.
App and demo HTML uses `Cache-Control: no-transform` to prevent automatic beacon
injection into the protected application and its frames. The public landing
page and documentation retain their existing analytics settings.
