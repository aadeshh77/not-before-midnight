# Not before midnight

A static site: no server, no database, no build step. Upload this folder to any static host
(Cloudflare Pages, Vercel, Netlify, GitHub Pages) and it works.

- `index.html`, `style.css`: the page
- `scene.js`: the owl, town, moon, stars and fireworks
- `app.js`: writing, sharing, waiting and opening
- `lock.js`: the time lock and the midnight maths
- `vendor/tlock.js`: tlock-js 0.9.0 (Apache-2.0 / MIT), bundled for the browser
- `og.png`: picture shown when a link is shared. If you move the site to another address, change
  the two `not-before-midnight.vercel.app` addresses at the top of `index.html`.

Live at https://not-before-midnight.vercel.app (Vercel project `not-before-midnight`).

Letters are encrypted to drand quicknet. Opening one needs a connection to a drand server
(`api.drand.sh` or `drand.cloudflare.com`). If that network ever shut down, sealed letters
could not be opened, so avoid dates many years away.
