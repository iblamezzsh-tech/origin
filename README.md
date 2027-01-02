# Origin

A single-page application site for Origin. Plain HTML, CSS and JavaScript, with no build step.

The page is one scroll-driven scene up to the form. The same lines are a current, a crowd walking the same road (pupils, students, workers, one line each), an O, hundreds of ideas, a signal, a building, the O opening into the road out (the product, a venture programme, investors) and closing into the O again, and the single line that leads into the application. They are drawn with WebGL2 in `story.js`, with no libraries: every scene lights and shades its lines (`gShade`), the picture is drawn as light into a floating-point buffer, then gets bloom, tone mapping and grain. Sharpness drops automatically on slow devices. All text and the form are ordinary HTML. With reduced motion, without WebGL2 or without JavaScript, the same text reads as a normal page.

Text timings are in `STOPS` (the road) and `BEATS` (the rest) in `story.js`; the scroll length is `.motion .story` in `styles.css`.

The whole page is available in Uzbek, English and Russian.

## Run locally

```sh
python3 -m http.server 8080
```

Then open http://localhost:8080.

## Configure the form endpoint

Set `formEndpoint` in `config.js`. The form sends a `POST` with these fields: `name`, `age`, `contact` (Telegram or phone), `current`, `follow_through`, `disagreement`, `collaboration`, `contribution`, `changed_mind`, `weekly_availability`, `other` (optional) and `language` (`uz`, `en` or `ru`).

- `"json"` sends `application/json`, with `age` as a number.
- `"form"` sends `application/x-www-form-urlencoded`.

Success matches the shipped site script: a `2xx` response whose JSON body contains `"ok": true`. A plain `Accepted` body, or any other `2xx` body that is not that JSON, is not treated as success. Errors keep the typed answers and allow another try. If the endpoint is missing, the form does not show a fake success.

Age is required and must be a whole number. There is no age range.

## Draft

Unfinished answers stay in `localStorage` under `origin-application-draft`, including the language used on the form. A draft saved by the previous site, with the same answer fields, is restored. The draft is cleared only after a successful submission. The chosen form language is stored separately under `origin-language`.

## Files

- `index.html`: page content and form
- `styles.css`: layout and type
- `config.js`: form endpoint
- `story.js`: the scroll-driven story
- `script.js`: form handling, drafts, language and the line that closes into an O
- `i18n.js`: all copy in three languages
- `fonts/`: self-hosted Sofia Sans Extra Condensed and Inter
