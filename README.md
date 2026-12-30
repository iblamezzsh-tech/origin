# Origin

A single-page application site for Origin. Plain HTML, CSS and JavaScript, with no build step and no dependencies.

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

## Files

- `index.html`: page content and form
- `styles.css`: layout, type and spacing
- `script.js`: wordmark movement, smooth scrolling and form handling
- `config.js`: form endpoint settings
- `fonts/`: self-hosted Inter, under the SIL Open Font License
