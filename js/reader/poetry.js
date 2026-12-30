  async function showPiece(kind, id) {
    const token = ++loadToken;
    closePopup();
    pageReader = historyUser;
    state.view = "piece";
    state.kind = kind;
    state.article = null;
    state.piece = null;
    if (!(await ensureCollection(kind, token))) return;
    state.notes = null;
    state.verseTab = "";
    const piece = state.collections[kind].pieces.find(function (item) { return item.id === id; });
    if (!piece) {
      state.view = "collection";
      main.innerHTML = "<p class='empty'>没有这一首。</p>";
      syncChrome();
      return;
    }
    selectReadingFonts(id, kind);
    const path = "data/reader/" + kind + "/" + id;
    skeleton("正在打开" + pieceTitle(piece));
    const content = fetchJson(path + ".json");
    const notes = fetchJson(path + ".notes.json").catch(function () { return null; });
    const credits = optionalData("credits", "reader/authors");
    const body = await content;
    if (token !== loadToken) return;
    state.piece = Object.assign({}, body, piece);
    if (pageReader === historyUser) {
      state.progress.collections[kind] = id;
      saveProgress();
    }
    renderPiece(false);
    Promise.all([notes, credits]).then(function ([detail]) {
      if (token !== loadToken || !detail) return;
      state.notes = detail;
      renderPiece(true, "details");
      refreshPopup();
    });
  }

  function pieceNeighbors(kind, id) {
    const list = (state.collections[kind] && state.collections[kind].pieces) || [];
    const i = list.findIndex(function (item) { return item.id === id; });
    return {
      prev: i > 0 ? list[i - 1] : null,
      next: i >= 0 && i < list.length - 1 ? list[i + 1] : null,
      index: i,
      total: list.length,
    };
  }

  function pieceTitle(item) {
    if (!item) return "";
    return state.progress.font === "t" ? item.title.t : item.title.s;
  }

  const VERSE_TABS = [
    ["vernacular", "译文"],
    ["notes", "注释"],
    ["analysis", "赏析"],
    ["background", "背景"],
    ["author", "作者"],
  ];
  const STANZA_LABELS = {
    s: ["上阕", "下阕"],
    t: ["上闋", "下闋"],
  };

  function bi(node) {
    if (!node) return "";
    if (typeof node === "string") return node;
    return state.progress.font === "t" ? (node.t || node.s || "") : (node.s || node.t || "");
  }

  function splitRows(tokens, stops) {
    const rows = [];
    let current = [];
    tokens.forEach(function (tok) {
      // An ending quote often has its own token after a full stop. Include
      // it in the same call to bindKinsoku as the preceding character.
      if (!current.length && rows.length && tok.punct && NO_LINE_START.includes(tok.t)) {
        rows[rows.length - 1].push(tok);
        return;
      }
      current.push(tok);
      if (tok.punct && stops.includes(tok.t)) {
        rows.push(current);
        current = [];
      }
    });
    if (current.length) rows.push(current);
    return rows;
  }

  function clauseRows(tokens) {
    return splitRows(tokens, "，。！？；");
  }

  function sentenceRows(tokens) {
    return splitRows(tokens, "。！？");
  }

  function addVerseLines(parent, tokens) {
    const rows = clauseRows(tokens);
    const nodes = rows.map(function (row) {
      const p = document.createElement("p");
      p.className = "orig verse-line" + (state.progress.pinyin ? " with-py" : "");
      const text = document.createElement("span");
      text.className = "verse-text";
      appendTokens(text, row);
      p.appendChild(text);
      parent.appendChild(p);
      return text;
    });
    if (state.piece) decorateFamous(nodes, state.piece.id, "");
  }

  function renderVerseBody(piece, kind, meta) {
    const body = document.createElement("div");
    if (piece.form === "prose") {
      body.className = "body prose";
      piece.lines.forEach(function (line) {
        const p = document.createElement("p");
        p.className = "orig para" + (state.progress.pinyin ? " with-py" : "");
        sentenceRows(line.tokens).forEach(function (row) {
          if (state.piece) appendMarked(p, row, state.piece.id, "");
          else appendTokens(p, row);
        });
        body.appendChild(p);
      });
      return body;
    }
    body.className = "body verse " + (piece.form === "ci" || kind === "ci" ? "ci" : "shi");
    const counts = kind === "ci" && meta && meta.stanzas && meta.stanzas.length > 1 ? meta.stanzas : null;
    if (!counts) {
      piece.lines.forEach(function (line) { addVerseLines(body, line.tokens); });
      return body;
    }
    const labels = STANZA_LABELS[state.progress.font === "t" ? "t" : "s"];
    let cursor = 0;
    counts.forEach(function (count, index) {
      const block = document.createElement("section");
      block.className = "stanza";
      const label = document.createElement("p");
      label.className = "stanza-label";
      label.textContent = labels[index] || "";
      block.appendChild(label);
      piece.lines.slice(cursor, cursor + count).forEach(function (line) {
        addVerseLines(block, line.tokens);
      });
      cursor += count;
      body.appendChild(block);
    });
    return body;
  }

  function fitVerse(body) {
    if (!body || !body.classList.contains("verse")) return;
    const width = body.clientWidth;
    if (!width) return;
    const markSpace = 48;
    const lines = Array.from(body.querySelectorAll(".verse-line"));
    body.querySelectorAll(".verse-break").forEach(br => br.remove());
    lines.forEach(function (line) {
      line.style.removeProperty("--cell");
      line.style.paddingRight = "";
    });
    // Measure at natural width, including each tone mark's actual advance.
    // Share the grid between regular pentameter/heptameter lines when it fits.
    const widest = new Map();
    const marked = new Set();
    const rows = lines.map(function (line) {
      const text = line.querySelector(".verse-text");
      const chars = Array.from(text.querySelectorAll(".zi"));
      const count = chars.length;
      const mark = line.querySelector(".famous-mark.at-end");
      if (mark) marked.add(count);
      const widths = chars.map(ch => ch.getBoundingClientRect().width);
      const needed = Math.ceil(Math.max(0, ...widths));
      const other = Array.from(text.querySelectorAll(".punct, .famous-mark"))
        .reduce((sum, el) => sum + el.getBoundingClientRect().width, 0);
      const natural = other + widths.reduce((sum, w) => sum + w, 0);
      widest.set(count, Math.max(widest.get(count) || 0, needed));
      return { line, text, chars, count, mark, needed, other, natural };
    });
    const margins = new Map();
    rows.forEach(function (row) {
      const { line, chars, count, mark, needed, other, natural } = row;
      // A mark on either line can shift both. Budget for it before deciding
      // whether to align the cells or break a line into 2+3 or 4+3.
      const maxWidth = width - (marked.has(count) ? markSpace : 0);
      const regular = count === 5 || count === 7;
      if (regular && natural > maxWidth) {
        const cut = chars[count === 7 ? 4 : 2];
        const br = document.createElement("br");
        br.className = "verse-break";
        (cut.closest(".keep") || cut).before(br);
        row.broken = true;
        return;
      }
      let span = natural;
      if (regular && line.classList.contains("with-py")) {
        const uniform = widest.get(count);
        const cell = uniform * count + other <= maxWidth ? uniform : needed;
        if (cell * count + other <= maxWidth) {
          line.style.setProperty("--cell", cell + "px");
          span = cell * count + other;
        }
      }
      const shift = span + 2 * markSpace - width;
      if (mark && shift > 0) {
        margins.set(count, Math.max(margins.get(count) || 0, Math.min(markSpace, shift)));
      }
    });
    rows.forEach(function ({ line, count, broken }) {
      if (!broken && margins.has(count)) line.style.paddingRight = margins.get(count) + "px";
    });
    rows.forEach(function ({ line, text, mark, chars }) {
      if (!mark || !chars.length) return;
      const rect = line.getBoundingClientRect();
      const end = chars[chars.length - 1].getBoundingClientRect();
      const anchor = (mark._anchor || text).getBoundingClientRect();
      const glyphHeight = parseFloat(getComputedStyle(chars[0]).lineHeight) || end.height;
      mark.style.left = Math.max(0, Math.min(width - 44, anchor.right - rect.left + 2)) + "px";
      mark.style.top = (end.bottom - rect.top - glyphHeight / 2 - 22) + "px";
    });
  }

  function renderPiece(keepScroll, reason) {
    const anchor = keepScroll && readingAnchor(reason);
    const piece = state.piece;
    const kind = state.kind;
    const data = state.collections[kind];
    const font = state.progress.font;
    const nav = pieceNeighbors(kind, piece.id);
    const title = pieceTitle(piece);
    const meta = pieceMeta();
    const wrap = document.createElement("article");
    selectReadingFonts(piece.id, kind);
    wrap.lang = font === "t" ? "zh-Hant" : "zh-Hans";
    const prose = piece.form === "prose";
    wrap.className = "reader " + (prose ? "prose-reader" : (kind === "tang" || piece.form === "shi" ? "shi-reader" : "ci-reader"));
    const kicker = document.createElement("p");
    kicker.className = "kicker";
    kicker.textContent = (font === "t" ? data.title.t : data.title.s) + " · " + (nav.index + 1) + " / " + nav.total;
    const h1 = document.createElement("h1");
    h1.textContent = title;
    wrap.appendChild(kicker);
    wrap.appendChild(h1);
    const author = meta && authorRecord(meta.author);
    if (author) {
      appendByline(wrap, bi(piece.author), [bi(author.era), author.years, bi(meta.form)].filter(Boolean).join(" · "));
    } else if (bi(piece.author)) {
      const byline = document.createElement("strong");
      byline.className = "byline";
      byline.textContent = bi(piece.author);
      wrap.appendChild(byline);
    }
    const body = renderVerseBody(piece, kind, meta);
    wrap.appendChild(body);
    const foot = document.createElement("div");
    foot.className = "reader-foot";
    const turn = document.createElement("p");
    turn.className = "verse-turn";
    const step = prose ? "篇" : "首";
    turn.appendChild(pieceTurn(kind, nav.prev, "上一" + step));
    turn.appendChild(pieceTurn(kind, nav.next, "下一" + step));
    foot.appendChild(turn);
    const hint = document.createElement("p");
    hint.className = "py-hint";
    hint.textContent = "点一个字，看《说文》。左右滑动可以换一首。";
    foot.appendChild(hint);
    wrap.appendChild(foot);
    appendReadingBar(wrap);
    const pager = document.createElement("nav");
    pager.className = "pager";
    pager.appendChild(piecePager(kind, nav.prev, "上一" + step));
    pager.appendChild(piecePager(kind, nav.next, "下一" + step));
    wrap.appendChild(pager);
    main.replaceChildren(wrap);
    layoutReading(body);
    document.title = title + " · 古文";
    syncChrome();
    const afterLayout = restoreReadingAnchor(anchor);
    if (document.fonts && document.fonts.status !== "loaded") {
      document.fonts.ready.then(function () {
        if (body.isConnected) layoutReading(body);
        if (afterLayout) afterLayout();
      });
    }
    if (!keepScroll && pageReader === historyUser) trackAccount({ type: "page_view", pieceId: kind + ":" + piece.id });
    beginReading();
  }

  function pieceTurn(kind, item, label) {
    const a = document.createElement("a");
    a.textContent = item ? label : "";
    if (!item) {
      a.className = "off";
      a.textContent = label;
      return a;
    }
    a.href = "#/" + kind + "/" + item.id;
    return a;
  }

  function piecePager(kind, item, label) {
    const a = document.createElement("a");
    const small = document.createElement("small");
    small.textContent = label;
    a.appendChild(small);
    if (!item) {
      a.href = "#/" + kind;
      a.appendChild(document.createTextNode("返回目录"));
      return a;
    }
    a.href = "#/" + kind + "/" + item.id;
    a.appendChild(document.createTextNode(pieceTitle(item)));
    return a;
  }
