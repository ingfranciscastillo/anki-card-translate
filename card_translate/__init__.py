"""Card Translate Button: adds a translate button to the answer side of every card."""

from __future__ import annotations

import json
import os

from aqt import gui_hooks, mw

ADDON_DIR = os.path.dirname(__file__)
ANSWER_CONTEXTS = {"reviewAnswer", "previewAnswer", "clayoutAnswer"}

DEFAULT_LABELS = {
    "en": {
        "show": "Translate",
        "hide": "Hide translation",
        "loading": "Translating…",
        "error": "Couldn't translate. Check your connection and try again.",
        "nothing": "Nothing to translate.",
    },
    "es": {
        "show": "Traducir",
        "hide": "Ocultar traducción",
        "loading": "Traduciendo…",
        "error": "No se pudo traducir. Revisa tu conexión y vuelve a intentarlo.",
        "nothing": "No hay nada que traducir.",
    },
}


def _read_web(name: str) -> str:
    with open(os.path.join(ADDON_DIR, "web", name), encoding="utf-8") as f:
        return f.read()


_JS = _read_web("translate.js")
_CSS = _read_web("translate.css")


def _ui_language() -> str:
    try:
        from anki.lang import current_lang

        return current_lang or "en"
    except Exception:
        return "en"


def _google_code(code: str) -> str:
    """Turn an Anki/locale code (es_ES, pt-BR, zh_TW) into a Google Translate code."""
    code = (code or "").strip().replace("_", "-")
    low = code.lower()
    if not low or low == "auto":
        return "auto"
    if low.startswith("zh"):
        return "zh-TW" if low in ("zh-tw", "zh-hk", "zh-hant") else "zh-CN"
    return low.split("-")[0]


def _note_type_name(card) -> str:
    try:
        return card.note_type()["name"]
    except Exception:
        try:
            return card.model()["name"]
        except Exception:
            return ""


def _on_card_will_show(html: str, card, context: str) -> str:
    if context not in ANSWER_CONTEXTS:
        return html

    cfg = mw.addonManager.getConfig(__name__) or {}
    if _note_type_name(card) in set(cfg.get("skip_note_types") or []):
        return html

    ui = _google_code(_ui_language())
    target = _google_code(cfg.get("target_language", "auto"))
    if target == "auto":
        target = ui if ui != "auto" else "en"

    labels = dict(DEFAULT_LABELS.get(ui, DEFAULT_LABELS["en"]))
    for key, value in (cfg.get("labels") or {}).items():
        if key in labels and isinstance(value, str) and value.strip():
            labels[key] = value

    payload = {
        "target": target,
        "source": _google_code(cfg.get("source_language", "auto")),
        "auto": bool(cfg.get("translate_automatically", False)),
        "key": str(cfg.get("shortcut_key", "t") or ""),
        "labels": labels,
    }
    js_cfg = json.dumps(payload, ensure_ascii=False).replace("</", "<\\/")
    return f"{html}<style>{_CSS}</style><script>{_JS}\nAnkiTranslate.init({js_cfg});</script>"


gui_hooks.card_will_show.append(_on_card_will_show)
