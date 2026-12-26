# RemakeLive Pages proxy

Cloudflare Worker: `remakelive-pages-proxy`, custom domain `remakelive.stream`.
The root redirects to `/TikTools-app/`. Other allowed projects keep their
GitHub Pages base paths, including demos, assets and documentation. The
origin remains `https://remakelive.github.io`; existing publishing workflows
and manifests are unchanged. GET and HEAD only, no visitor cookies or
authorization forwarded, no arbitrary upstream. Unknown paths return 404.

Check: the six project landings and TikTools demo return 200 through the
custom domain; unknown project returns 404. SSL and DNS are managed by
Cloudflare. No plan upgrade is required.
