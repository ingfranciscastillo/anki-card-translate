**target_language**: language to translate into, as a code such as `es`, `pt`, `fr`, `de`, `ja` or `zh-CN`. `auto` uses Anki's interface language.

**source_language**: language of your cards. `auto` detects it for each paragraph, and paragraphs already in the target language are left alone.

**translate_automatically**: `true` translates every answer as soon as it is shown, without pressing the button.

**shortcut_key**: key that shows or hides the translation on the answer side. Leave it empty (`""`) to turn the shortcut off.

**skip_note_types**: note types that never get the button, for example `["Basic", "Cloze"]`. Useful for note types whose template already has its own translation.

**labels**: custom text for the button and messages. Leave a label empty to use the default text for Anki's interface language.

- `show`: button text before translating
- `hide`: button text while the translation is visible
- `loading`: button text while waiting for the translation
- `error`: message when the translation fails
- `nothing`: message when everything is already in the target language

Translations come from Google Translate and need an internet connection. The text of the answer you translate is sent to Google.
