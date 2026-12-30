  // A small index per volume keeps the thousands of article URLs off the
  // homepage. The resume link can reuse just the last article's heading.
  const fontIndices = new Map();
  let readingFonts = null;

  function selectReadingFonts(id, kind, { titleOnly = false } = {}) {
    if (!window.FontFace || !document.fonts) return;
    const side = titleOnly ? "title" : state.progress.font;
    const group = /^[stc]\d{3}$/.test(id) ? id.slice(0, 2) : (kind || id.split("-")[0]);
    const work = group + "/" + id;
    if (readingFonts && readingFonts.work !== work) clearReadingFonts();
    if (readingFonts && readingFonts.side === side) return;
    // A script change often needs only a different body face, sometimes none.
    const faces = readingFonts ? readingFonts.faces : new Map();
    const current = readingFonts = { work, side, faces };
    if (!fontIndices.has(group)) {
      fontIndices.set(group, fetchJson("css/fonts/index/" + group + ".json").catch(function () {
        fontIndices.delete(group);
        return null;
      }));
    }
    current.ready = fontIndices.get(group).then(async function (index) {
      if (current !== readingFonts || !index || !index[id]) return;
      const paths = index[id];
      for (const [path, face] of faces) {
        if (path === paths[side] || path === paths.title) continue;
        document.fonts.delete(face);
        faces.delete(path);
      }
      const wanted = [["Lucca Title", paths.title]];
      if (!titleOnly) wanted.push(["Lucca Kai", paths[side]]);
      for (const [family, path] of wanted) {
        if (faces.has(path)) continue;
        if (!/^css\/fonts\/(kai|title)\/[a-z0-9-]+\.[a-f0-9]{12}\.woff2$/.test(path)) continue;
        const face = new FontFace(family, 'url("' + path + '") format("woff2")', { display: "swap" });
        faces.set(path, face);
      }
      // Download off-document. Capture the current character just before the
      // swap, after any scrolling or replacement of the loading skeleton.
      const pending = Array.from(faces.values()).filter(face => !document.fonts.has(face));
      if (!pending.length) return;
      const results = await Promise.allSettled(pending.map(face => face.load()));
      if (current !== readingFonts) return;
      const body = main.querySelector(".body");
      const anchor = body && readingAnchor("fonts");
      results.forEach(result => {
        if (result.status === "fulfilled") document.fonts.add(result.value);
      });
      if (body) layoutReading(body);
      if (anchor) restoreReadingAnchor(anchor);
    });
  }

  function clearReadingFonts() {
    if (!readingFonts) return;
    readingFonts.faces.forEach(face => document.fonts.delete(face));
    readingFonts = null;
  }
