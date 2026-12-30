# Origin

A single-page application site for Origin. Plain HTML, CSS and JavaScript, with no build step. The animated background uses a self-hosted copy of three.js.

## Run locally

```sh
python3 -m http.server 8080
```

Then open http://localhost:8080. Any static file server works.

## Deploy

Publish the repository root as a static site on any host, such as GitHub Pages, Netlify, Vercel or Cloudflare Pages. Leave the build command empty and set the output directory to the repository root. All paths are relative, so the site also works from a subdirectory.

## Configure the form endpoint

Set `formEndpoint` in `config.js`:

```js
window.ORIGIN_CONFIG = {
  formEndpoint: "https://example.com/api/applications",
  formFormat: "json",
};
```

While `formEndpoint` is empty, the form runs in demonstration mode. It shows the confirmation and sends nothing. Set the endpoint before going live.

The form sends a `POST` with these fields: `name`, `age`, `current`, `follow_through`, `disagreement`, `collaboration` and `other` (optional, may be empty).

- `"json"` sends `application/json`, with `age` as a number.
- `"form"` sends `application/x-www-form-urlencoded`, which suits most hosted form services.

Any `2xx` response counts as success, unless its JSON body contains `"ok": false` or `"success": false`. Errors and timeouts (15 seconds) show an inline message and keep the answers in place.

If the endpoint is on another domain, it must allow cross-origin requests (CORS) from the site's domain. Everything in `config.js` is public, so do not put secrets there. Validate submissions on the server as well.

## Background

The animated background is an adaptation of ["Rounded Box - Matcap texture"](https://codepen.io/vcomics/pen/JjpgBwY) by Victor Vergara, used under the MIT License. The license notices are in `background/LICENSE.txt`.

`background.js` draws the scene on a canvas fixed behind the page. A black overlay dims it, more strongly once the content is in view; adjust `DIM_OPENING` and `DIM_CONTENT` in `script.js`. Visitors who prefer reduced motion see a still frame. Touch and narrow screens render at up to 30 frames per second with a lower resolution. If WebGL is unavailable, the page stays black.

## Files

- `index.html`: page content and form
- `styles.css`: layout, type and spacing
- `script.js`: wordmark movement, background dimming, smooth scrolling and form handling
- `background.js`: animated 3D background
- `background/`: three.js r140 (bundled with `RoundedBoxGeometry`), the two Unsplash textures and license notices
- `config.js`: form endpoint settings
- `fonts/`: self-hosted Inter, under the SIL Open Font License
