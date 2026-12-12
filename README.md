# Card Translate Button

An Anki add-on that puts a Translate button on the answer side of every card. Press it, or the T key, and each paragraph, list item or table cell shows its translation right below the original. Press it again to hide the translations.

It works with any note type and needs no API key or account. Your notes stay as they are, because the translations only appear on screen while you review.

## Install

Download `card_translate.ankiaddon` from the [Releases page](../../releases/latest) and double-click it, or open Anki and use Tools → Add-ons → Install from file. Then restart Anki.

## How it works

When Anki shows an answer, the add-on takes the text after the line between question and answer (`<hr id=answer>`), or the whole card if that line is missing. It splits the text into blocks (paragraphs, list items, table cells, and loose text between them), sends them to Google Translate in a few batched requests, and puts each translation under its block.

The add-on leaves blocks that are already in the target language untouched, and skips audio buttons, images, code and form fields.

## Settings

Tools → Add-ons → Card Translate Button → Config.

| Option | Default | What it does |
|---|---|---|
| `target_language` | `auto` | Language to translate into, such as `es`, `pt`, `fr` or `zh-CN`. `auto` uses Anki's interface language. |
| `source_language` | `auto` | Language of your cards. `auto` detects it for each block. |
| `translate_automatically` | `false` | Translate every answer as soon as it is shown. |
| `shortcut_key` | `t` | Key that shows or hides the translation. Empty turns the shortcut off. |
| `skip_note_types` | `[]` | Note types that never get the button. |
| `labels` | empty | Custom button and message text. Empty labels use the default for Anki's interface language (English and Spanish are built in). |

## Privacy

Translations come from Google Translate's free web endpoint (`translate.googleapis.com`). Pressing the button sends the text of that answer to Google, and with automatic translation on, every answer you see is sent. The add-on sends nothing else.

## Limitations

- Needs an internet connection.
- Desktop only: AnkiDroid and AnkiMobile don't run add-ons.
- The Google endpoint is not an official API and could change or start limiting requests.

## Development

```
card_translate/        add-on source (this folder is what Anki loads)
  __init__.py          hooks into card_will_show and injects the script
  web/translate.js     finds text blocks, calls the translator, inserts results
  web/translate.css    button and translation styles
  config.json          default settings
  config.md            help shown in Anki's config editor
  manifest.json        package name and version
build.py               builds dist/card_translate.ankiaddon
docs/                  AnkiWeb listing text
```

To try changes, copy or symlink `card_translate/` into your Anki `addons21` folder and restart Anki. To release:

1. Bump `human_version` in `card_translate/manifest.json` and add an entry to [CHANGELOG.md](CHANGELOG.md).
2. Run `python3 build.py`.
3. Upload `dist/card_translate.ankiaddon` at https://ankiweb.net/shared/upload and attach it to a GitHub release.

## License

MIT. See [LICENSE](LICENSE).
