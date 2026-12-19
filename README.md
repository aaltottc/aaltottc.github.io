# Aalto Table Tennis Club website

This is a theme-free Hugo site. Install Hugo to build or preview it:

```sh
hugo --gc --minify
hugo server --disableFastRender --ignoreCache
```

## Repository structure

Put new files in the directory that matches their role:

| Directory or file | What belongs there |
| --- | --- |
| `hugo.toml` | Site settings, languages, output formats, and shared parameters. `params.events.placeholderImage` sets the fallback image for events without an `image` field. |
| `content/` | Markdown pages. Put events in `content/events/` and news or club updates in `content/posts/`. Front matter supplies each page's title, dates, description, and optional image. |
| `content/events/` | Event content. Use `hugo new events/<event>.md` to start from the event archetype. Localized versions use the same filename with `.fi.md` or `.sv.md`, such as `weekly-games.fi.md`. |
| `data/attc.yaml` | Structured club information, including board members, FAQs, and the partnership and board email addresses. |
| `data/social.yaml` | Social link names, URLs, Font Awesome classes, display order (`weight`), and optional call-to-action translation keys. Shortcodes read destinations from this file. |
| `i18n/` | Interface translations. Keep matching keys in `en.yaml`, `fi.yaml`, and `sv.yaml`. |
| `layouts/` | Hugo templates. Put reusable components in `_partials/` and Markdown shortcodes in `shortcodes/`. Events and posts on the homepage and archive pages open their full content in dialogs. |
| `assets/scss/` | Site styles. `main.scss` imports section styles; shared design variables are in `_variables.scss`. |
| `assets/js/` | Site JavaScript and locally bundled browser libraries. Keep site behavior in `aaltottc.js`. |
| `assets/images/` | Images used by templates and content as Hugo resources, including banners, event images, post images, and the configured event fallback image. For example, `image = "/images/events/example.webp"` refers to `assets/images/events/example.webp`. |
| `static/` | Files copied directly to the published site at the same URL path, such as redirects and files linked directly from Markdown. |
| `archetypes/` | Front matter and content starters used by `hugo new`. |

## Social link shortcodes

Use the social name from `data/social.yaml` to create a Markdown link whose destination follows changes to that YAML entry. The second argument is an optional link label:

```markdown
{{< social-link "Telegram" "Join our Telegram group" >}}
{{< social-link "Telegram" >}}
```

The `social-links` shortcode displays all configured icons in weight order. It is icon-only by default; `{{< social-links cta="true" >}}` adds the translated calls to action.

Hugo generates `public/` and cached resources under `resources/_gen/`; do not edit or commit generated output.

