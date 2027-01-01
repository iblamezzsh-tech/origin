# Origin

A single-page application site for Origin. Plain HTML, CSS and JavaScript, with no build step.

The page is a scroll-told explanation of Origin, in Uzbek. It opens on the Uzbek story. Optional UZ, EN and RU controls translate the form and page controls; the scene texts stay Uzbek. There is no language chooser in front of the opening. A line on a canvas carries the story. Text and the application form are ordinary HTML. GSAP and ScrollTrigger pin the story stage and scrub the line from native scroll.

## Run locally

```sh
python3 -m http.server 8080
```

Then open http://localhost:8080.

## Configure the form endpoint

Set `formEndpoint` in `config.js`. The form sends a `POST` with these fields: `name`, `age`, `current`, `follow_through`, `disagreement`, `collaboration`, `contribution`, `changed_mind`, `weekly_availability`, `other` (optional) and `language` (`uz`, `en` or `ru`).

- `"json"` sends `application/json`, with `age` as a number.
- `"form"` sends `application/x-www-form-urlencoded`.

Success matches the shipped site script: a `2xx` response whose JSON body contains `"ok": true`. A plain `Accepted` body, or any other `2xx` body that is not that JSON, is not treated as success. Errors keep the typed answers and allow another try. If the endpoint is missing, the form does not show a fake success.

Age is required and must be a whole number. There is no age range.

## Draft

Unfinished answers stay in `localStorage` under `origin-application-draft`, including the language used on the form. A draft saved by the previous site, with the same answer fields, is restored. The draft is cleared only after a successful submission. The chosen form language is stored separately under `origin-language`.

## Scene config

`config.js` holds the scene texts, spacing, `MEMBER_COUNT` and `SEAT_COUNT`.

## Files

- `index.html`: page content and form
- `styles.css`: layout and type
- `config.js`: form endpoint, scene copy, spacing, member count
- `story.js`: ScrollTrigger pin and scrub, canvas line, reduced motion
- `script.js`: form handling, draft saving and optional form language
- `i18n.js`: Uzbek, English and Russian form and control copy
- `vendor/`: GSAP 3.15.1 and ScrollTrigger 3.15.1, with license notices
- `fonts/`: self-hosted Inter
