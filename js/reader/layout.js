  const NO_LINE_START = "，。！？；、：」』）】》〉〕〗､”’";
  const NO_LINE_END = "「『（【《〈〔〖“‘";
  const PUNCT_OPEN = "「『（【《〈〔〖“‘";
  const PUNCT_CLOSE = "」』）】》〉〕〗”’";
  const PUNCT_STOP = "。！？";
  const PUNCT_PAUSE = "，、；：､";

  function classifyPunct(span, text) {
    Array.from(text).forEach(function (ch) {
      if (PUNCT_OPEN.indexOf(ch) >= 0) span.classList.add("punct-open");
      else if (PUNCT_CLOSE.indexOf(ch) >= 0) span.classList.add("punct-close");
      else if (PUNCT_STOP.indexOf(ch) >= 0) span.classList.add("punct-stop");
      else if (PUNCT_PAUSE.indexOf(ch) >= 0) span.classList.add("punct-pause");
    });
  }

  // The collections route also renders prose lessons.
  function layoutReading(body) {
    if (body.classList.contains("verse")) fitVerse(body);
    else balanceProse(main);
  }

  function balanceProse(root) {
    if (!root) return;
    // The browser balances short lines. For longer paragraphs avoid an
    // isolated last character without forcing layout after each insertion.
    root.querySelectorAll("br.balance").forEach(br => br.remove());
    const breaks = [];
    root.querySelectorAll(".body.prose .orig").forEach(function (orig) {
      const chars = orig.querySelectorAll(".zi");
      if (chars.length < 6) return;
      const last = chars.length - 1;
      const bottom = chars[last].getBoundingClientRect().bottom;
      if (bottom - chars[last - 2].getBoundingClientRect().bottom < 10) return;
      const previous = chars[last - 2].getBoundingClientRect().bottom;
      let start = last - 2;
      while (start > 0 && previous - chars[start - 1].getBoundingClientRect().bottom < 10) start--;
      if (last - start < 5) return;
      const cut = chars[start + Math.floor((last - start + 1) / 2)];
      breaks.push(cut.closest(".keep") || cut);
    });
    breaks.forEach(function (cut) {
      const br = document.createElement("br");
      br.className = "balance";
      cut.before(br);
    });
  }

  function readingAnchor(reason) {
    const y = window.scrollY;
    if (atRestoredPosition()) {
      // Reuse the same character across toggles. A saved offset belongs to the
      // finished layout, so reapply it when late dictionary data adds pinyin.
      const previous = restoredPosition.anchor;
      if (previous.index != null || reason === "details" || reason === "fonts") return previous;
    }
    if (!y) return null;
    const chars = main.querySelectorAll(".body .zi");
    const header = document.querySelector(".top").getBoundingClientRect().bottom;
    // Character order is stable across layouts. Avoid measuring every line of a long book.
    let lo = 0, hi = chars.length;
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (chars[mid].getBoundingClientRect().top < header) lo = mid + 1;
      else hi = mid;
    }
    const top = chars[lo] && chars[lo].getBoundingClientRect().top;
    return top < window.innerHeight ? { index: lo, top: top, y: y } : { y: y };
  }

  function restoreReadingAnchor(anchor) {
    if (!anchor) {
      restoredPosition = null;
      window.scrollTo(0, 0);
      return;
    }
    const target = anchor.index != null && main.querySelectorAll(".body .zi")[anchor.index];
    if (!target) return restoreReadingY(anchor.y);
    function align() {
      restoreReadingY(window.scrollY + target.getBoundingClientRect().top - anchor.top, anchor);
    }
    align();
    const position = restoredPosition;
    // Repeat after fonts and line balancing only if the reader hasn't moved on.
    return function () {
      if (target.isConnected && restoredPosition === position && atRestoredPosition()) align();
    };
  }

  let balanceToken = 0;
  function scheduleBalance(afterLayout) {
    const token = ++balanceToken;
    const run = function () {
      if (token !== balanceToken) return;
      if (!main.querySelector(".body.prose")) return;
      balanceProse(main);
      if (afterLayout) afterLayout();
    };
    const kick = function () { requestAnimationFrame(run); };
    if (document.fonts && document.fonts.status !== "loaded") document.fonts.ready.then(kick);
    else kick();
  }

  function takeEdgeChar(word, edge) {
    if (!word || !word.classList || !word.classList.contains("word")) return null;
    const zi = edge === "last" ? word.lastElementChild : word.firstElementChild;
    if (!zi) return null;
    return zi;
  }

  function bindKinsoku(parent) {
    const puncts = Array.from(parent.querySelectorAll(":scope > .punct"));
    puncts.forEach(function (el) {
      const text = el.textContent || "";
      const chars = Array.from(text);
      const glueLeft = chars.some(function (ch) { return NO_LINE_START.indexOf(ch) >= 0; });
      const glueRight = chars.some(function (ch) { return NO_LINE_END.indexOf(ch) >= 0; });
      if (!glueLeft && !glueRight) return;
      const prev = el.previousElementSibling;
      const next = el.nextElementSibling;
      if (glueLeft && prev && prev.classList.contains("keep")) {
        prev.appendChild(el);
        return;
      }
      const left = glueLeft ? takeEdgeChar(prev, "last") : null;
      const right = glueRight ? takeEdgeChar(next, "first") : null;
      if (!left && !right) return;
      const keep = document.createElement("span");
      keep.className = "keep";
      if (left) {
        left.replaceWith(keep);
        keep.appendChild(left);
        if (prev && prev.classList.contains("word") && !prev.childElementCount) prev.remove();
      } else {
        el.replaceWith(keep);
      }
      if (!keep.contains(el)) keep.appendChild(el);
      if (right) {
        keep.appendChild(right);
        if (next && next.classList.contains("word") && !next.childElementCount) next.remove();
      }
    });
  }

  function appendTokens(parent, tokens) {
    tokens.forEach(function (tok) {
      if (tok.punct) {
        const span = document.createElement("span");
        span.className = "punct";
        const text = state.progress.font === "t" ? tok.t : (tok.s || tok.t);
        span.textContent = text;
        classifyPunct(span, text);
        parent.appendChild(span);
        return;
      }
      const word = document.createElement("span");
      word.className = "word";
      const chars = Array.from(tok.t);
      const shown = Array.from(fontOf(tok));
      const glyphs = shown.length ? shown : chars;
      const reading = readingOf(tok);
      const aligned = glyphs.length === chars.length && reading.parts.length === chars.length;
      glyphs.forEach(function (glyph, index) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "zi";
        const simpChars = Array.from(tok.s || tok.t || "");
        btn.dataset.han = simpChars[index] || glyph;
        const syllable = aligned ? reading.parts[index] : "";
        if (state.progress.pinyin && syllable) {
          const ruby = document.createElement("i");
          ruby.className = "py-ruby";
          ruby.lang = "zh-Latn-pinyin";
          ruby.textContent = syllable;
          btn.appendChild(ruby);
          // 字格按拼音宽度撑开，长音节不再和邻字的拼音挤在一起。
          btn.dataset.py = syllable;
        }
        btn.appendChild(document.createTextNode(glyph));
        btn.addEventListener("click", function () {
          if (Date.now() - lastSwipeAt < 450) return;
          openPopup(tok, aligned ? index : Math.min(index, chars.length - 1), btn);
        });
        word.appendChild(btn);
      });
      parent.appendChild(word);
    });
    bindKinsoku(parent);
  }
