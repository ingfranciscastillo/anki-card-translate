/* Card Translate Button: translates the answer side of a card, paragraph by paragraph. */
(function () {
  "use strict";

  var NS = (window.AnkiTranslate = window.AnkiTranslate || {});
  var ENDPOINT = "https://translate.googleapis.com/translate_a/t?client=gtx&format=html";
  var MAX_CHARS = 4000;
  var MAX_ITEMS = 60;
  var SKIP =
    "script,style,audio,video,img,svg,canvas,iframe,object,button,input,textarea,select," +
    "code,pre,rt,rp,noscript,template,.atr-bar,.atr-tr,.replay-button,.soundLink,#typeans,[data-atr-skip]";
  var AV_TAG = /\[(?:anki:play:[^\]]*|sound:[^\]]*)\]/g;
  var HAS_LETTER = /[A-Za-zÀ-ɏͰ-῿぀-ヿ㐀-鿿가-힯]/;

  function hasWords(text) {
    return HAS_LETTER.test(text.replace(AV_TAG, ""));
  }
  function isSkipped(el) {
    return el.matches ? el.matches(SKIP) : false;
  }
  function displayOf(el) {
    return window.getComputedStyle(el).display;
  }
  function isHidden(el) {
    var cs = window.getComputedStyle(el);
    return cs.display === "none" || cs.visibility === "hidden";
  }
  function isBlock(el) {
    var d = displayOf(el);
    return d !== "none" && d !== "contents" && d.indexOf("inline") !== 0;
  }
  function hasBlockInside(el) {
    var all = el.querySelectorAll("*");
    for (var i = 0; i < all.length; i++) {
      if (!all[i].closest(SKIP) && isBlock(all[i])) return true;
    }
    return false;
  }

  /* Find the pieces of text to translate: block elements without nested blocks,
     plus runs of loose text and inline elements between blocks. */
  function collect(nodes, units) {
    var run = [];

    function flush() {
      if (!run.length) return;
      var text = run
        .map(function (n) {
          return n.textContent;
        })
        .join("");
      if (hasWords(text)) {
        var span = document.createElement("span");
        span.className = "atr-run";
        run[0].parentNode.insertBefore(span, run[0]);
        run.forEach(function (n) {
          span.appendChild(n);
        });
        units.push({ el: span, after: true });
      }
      run = [];
    }

    Array.prototype.slice.call(nodes).forEach(function (node) {
      if (node.nodeType === 3) {
        run.push(node);
        return;
      }
      if (node.nodeType !== 1) return;
      if (node.tagName === "BR") {
        if (run.length) run.push(node);
        return;
      }
      if (isSkipped(node) || isHidden(node)) {
        flush();
        return;
      }
      if (isBlock(node)) {
        flush();
        if (hasBlockInside(node)) collect(node.childNodes, units);
        else if (hasWords(node.textContent)) units.push({ el: node, after: false });
        return;
      }
      run.push(node);
    });
    flush();
  }

  function answerNodes(root) {
    var hr = root.querySelector("hr#answer");
    if (!hr) return { nodes: root.childNodes, anchor: null };
    var nodes = [];
    for (var n = hr.nextSibling; n; n = n.nextSibling) nodes.push(n);
    return { nodes: nodes, anchor: hr };
  }

  function escapeHtml(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function htmlToText(html) {
    var withBreaks = html.replace(/<br\s*\/?>\s*/gi, "\n").replace(/<[^>]+>/g, "");
    var t = document.createElement("textarea");
    t.innerHTML = withBreaks;
    return t.value.trim();
  }
  function textOf(el) {
    return el.innerText
      .replace(AV_TAG, "")
      .split("\n")
      .map(function (l) {
        return l.replace(/\s+/g, " ").trim();
      })
      .filter(Boolean)
      .join("\n");
  }

  function request(texts, cfg) {
    var body = texts
      .map(function (t) {
        return "q=" + encodeURIComponent(escapeHtml(t).replace(/\n/g, "<br>"));
      })
      .join("&");
    var url = ENDPOINT + "&sl=" + encodeURIComponent(cfg.source) + "&tl=" + encodeURIComponent(cfg.target);
    return fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
      body: body,
    })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (data) {
        if (!Array.isArray(data)) data = [data];
        if (data.length !== texts.length) throw new Error("Unexpected response");
        return data.map(function (item) {
          return Array.isArray(item)
            ? { text: htmlToText(String(item[0])), lang: item[1] || null }
            : { text: htmlToText(String(item)), lang: null };
        });
      });
  }

  function translateAll(texts, cfg) {
    var batches = [];
    var cur = [];
    var len = 0;
    texts.forEach(function (t, i) {
      if (cur.length && (len + t.length > MAX_CHARS || cur.length >= MAX_ITEMS)) {
        batches.push(cur);
        cur = [];
        len = 0;
      }
      cur.push(i);
      len += t.length;
    });
    if (cur.length) batches.push(cur);

    var out = new Array(texts.length);
    return Promise.all(
      batches.map(function (idx) {
        return request(
          idx.map(function (i) {
            return texts[i];
          }),
          cfg
        ).then(function (res) {
          idx.forEach(function (i, k) {
            out[i] = res[k];
          });
        });
      })
    ).then(function () {
      return out;
    });
  }

  function sameLanguage(lang, target) {
    if (!lang) return false;
    return lang.toLowerCase().split("-")[0] === target.toLowerCase().split("-")[0];
  }

  NS.init = function (cfg) {
    var root = document.getElementById("qa") || document.body;
    var old = root.querySelectorAll(".atr-bar");
    for (var i = 0; i < old.length; i++) old[i].parentNode.removeChild(old[i]);
    root.classList.remove("atr-off");
    NS.toggle = null;

    var found = answerNodes(root);
    var units = [];
    collect(found.nodes, units);
    if (!units.length) return;

    var bar = document.createElement("div");
    bar.className = "atr-bar";
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "atr-btn";
    btn.setAttribute("aria-pressed", "false");
    btn.textContent = cfg.labels.show;
    var status = document.createElement("span");
    status.className = "atr-status";
    status.setAttribute("role", "status");
    bar.appendChild(btn);
    bar.appendChild(status);
    if (found.anchor) found.anchor.parentNode.insertBefore(bar, found.anchor.nextSibling);
    else root.insertBefore(bar, root.firstChild);

    var state = "idle";

    function setShown(on) {
      root.classList.toggle("atr-off", !on);
      btn.textContent = on ? cfg.labels.hide : cfg.labels.show;
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    }

    function toggle() {
      if (state === "loading" || state === "nothing") return;
      if (state === "done") {
        setShown(root.classList.contains("atr-off"));
        return;
      }
      var texts = units.map(function (u) {
        return textOf(u.el);
      });
      state = "loading";
      btn.disabled = true;
      btn.textContent = cfg.labels.loading;
      status.textContent = "";
      translateAll(texts, cfg)
        .then(function (res) {
          var added = 0;
          units.forEach(function (u, i) {
            var r = res[i];
            if (!r || !r.text || sameLanguage(r.lang, cfg.target)) return;
            if (r.text.toLowerCase() === texts[i].toLowerCase()) return;
            var d = document.createElement("div");
            d.className = "atr-tr";
            d.lang = cfg.target;
            d.textContent = r.text;
            if (u.after) u.el.parentNode.insertBefore(d, u.el.nextSibling);
            else u.el.appendChild(d);
            added++;
          });
          if (!added) {
            state = "nothing";
            btn.textContent = cfg.labels.show;
            btn.disabled = true;
            status.textContent = cfg.labels.nothing;
            return;
          }
          state = "done";
          btn.disabled = false;
          setShown(true);
        })
        .catch(function () {
          state = "idle";
          btn.disabled = false;
          btn.textContent = cfg.labels.show;
          status.textContent = cfg.labels.error;
        });
    }

    btn.addEventListener("click", toggle);
    NS.toggle = toggle;
    NS.key = (cfg.key || "").toLowerCase();

    if (!NS.keyBound) {
      NS.keyBound = true;
      document.addEventListener("keydown", function (e) {
        if (!NS.key || e.ctrlKey || e.metaKey || e.altKey) return;
        if ((e.key || "").toLowerCase() !== NS.key) return;
        var a = document.activeElement;
        if (a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA" || a.isContentEditable)) return;
        if (!document.querySelector(".atr-bar") || !NS.toggle) return;
        e.preventDefault();
        NS.toggle();
      });
    }

    if (cfg.auto) toggle();
  };
})();
