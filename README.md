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

The form sends a `POST` with these fields: `name`, `age`, `current`, `follow_through`, `disagreement`, `collaboration`, `contribution`, `changed_mind`, `weekly_availability`, `other` (optional, may be empty) and `language` (`ru`, `en` or `uz`, the language the page was in at submission).

- `"json"` sends `application/json`, with `age` as a number.
- `"form"` sends `application/x-www-form-urlencoded`, which suits most hosted form services.

Any `2xx` response counts as success, unless its JSON body contains `"ok": false` or `"success": false`. Errors and timeouts (15 seconds) show an inline message and keep the answers in place.

If the endpoint is on another domain, it must allow cross-origin requests (CORS) from the site's domain. Everything in `config.js` is public, so do not put secrets there. Validate submissions on the server as well.

## Languages

The site is available in Russian, English and Uzbek. On the first visit the opening screen offers the three languages. The choice is saved in `localStorage` under `origin-language` (`ru`, `en` or `uz`), and later visits open directly in that language. The switch in the top-right corner changes it. Remove that key to see the first-visit screen again.

All copy lives in `i18n.js`. Elements in `index.html` refer to its keys through `data-i18n` (text) and `data-i18n-label` (`aria-label`). The English text in `index.html` is the fallback without JavaScript, so keep it in step with the `en` entries. Uzbek copy uses U+02BB (ʻ) in oʻ and gʻ and U+02BC (ʼ) for the tutuq belgisi.

## Draft

The form keeps an unfinished application in `localStorage` under `origin-application-draft`, separate from `origin-language`. The draft stores every answer, the current language and the time it was saved. Answers are written automatically as they are typed (after a short pause) and again when the page is left. A quiet line above the buttons says that the draft is saved on this device. **Save for now** sits beside **Send application** and does the same at once. A short confirmation appears under the buttons.

The circle is for ages 16–24. The form states that range beside the age field and rejects any other age.

On a later visit the saved answers are restored and, after the opening, the form is brought into view so the applicant can continue. A refresh restores the answers and leaves the browser's scroll position as it was. If the language was not already chosen, a valid language on the draft opens the site the way a returning visitor's saved choice does. If the applicant still has to pick a language, the restored answers are waiting once they enter. The draft is cleared only after a successful submission.

If storage is unavailable, or the saved draft cannot be read (missing fields, wrong types, unknown language), it is ignored and the form behaves as it did before.

## Background

The animated background is an adaptation of ["Rounded Box - Matcap texture"](https://codepen.io/vcomics/pen/JjpgBwY) by Victor Vergara, used under the MIT License. The license notices are in `background/LICENSE.txt`.

`background.js` draws the scene on a canvas fixed behind the page. A black overlay dims it, more strongly once the content is in view; adjust `DIM_OPENING` and `DIM_CONTENT` in `script.js`. Visitors who prefer reduced motion see a still frame. Touch and narrow screens render at up to 30 frames per second with a lower resolution. If WebGL is unavailable, the page stays black.

## Files

- `index.html`: page content and form
- `styles.css`: layout, type and spacing
- `i18n.js`: Russian, English and Uzbek copy
- `script.js`: language choice, wordmark movement, background dimming, form handling and draft saving
- `background.js`: animated 3D background
- `background/`: three.js r140 (bundled with `RoundedBoxGeometry`), the two Unsplash textures and license notices
- `config.js`: form endpoint settings
- `fonts/`: self-hosted Inter for body text, Source Serif 4 for headings, and Cormorant Garamond for the wordmark, all under the SIL Open Font License
- `favicon.svg`: browser tab icon on a transparent background, white in dark mode and dark in light mode
- `favicon.ico`: fallback tab icon (16, 32 and 48 px) in grey on a transparent background. Keep `sizes="32x32"` on its link in `index.html`, or Chrome uses it in place of the SVG
- `favicon-32x32.png`: PNG fallback tab icon, in the same grey
- `apple-touch-icon.png`: 180 px home screen icon for iOS, on black
