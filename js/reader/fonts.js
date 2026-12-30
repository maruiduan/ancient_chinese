  // A small index per volume keeps the thousands of article URLs off the
  // homepage. Only the active article owns faces in the document font set.
  const fontIndices = new Map();
  let readingFonts = null;

  function selectReadingFonts(id, kind) {
    if (!window.FontFace || !document.fonts) return;
    const side = state.progress.font;
    const group = /^[stc]\d{3}$/.test(id) ? id.slice(0, 2) : (kind || id.split("-")[0]);
    const key = group + "/" + id + "/" + side;
    if (readingFonts && readingFonts.key === key) return;
    clearReadingFonts();
    const current = readingFonts = { key: key, faces: [] };
    if (!fontIndices.has(group)) {
      fontIndices.set(group, fetchJson("css/fonts/index/" + group + ".json").catch(function () {
        fontIndices.delete(group);
        return null;
      }));
    }
    current.ready = fontIndices.get(group).then(function (index) {
      if (current !== readingFonts || !index || !index[id]) return;
      const paths = index[id];
      for (const [family, path] of [["Lucca Kai", paths[side]], ["Lucca Title", paths.title]]) {
        if (!/^css\/fonts\/(kai|title)\/[a-z0-9-]+\.[a-f0-9]{12}\.woff2$/.test(path)) continue;
        const face = new FontFace(family, 'url("' + path + '") format("woff2")', { display: "swap" });
        document.fonts.add(face);
        current.faces.push(face);
      }
      // Registration can happen after the first document.fonts.ready. Keep
      // the existing local type if the network fails, without blocking text.
      const anchor = readingAnchor("fonts");
      const afterLayout = anchor && restoreReadingAnchor(anchor);
      return Promise.allSettled(current.faces.map(face => face.load())).then(function () {
        if (current !== readingFonts) return;
        if (kind) fitVerse(main.querySelector(".body.verse"));
        else balanceProse(main);
        if (afterLayout) afterLayout();
      });
    });
  }

  function clearReadingFonts() {
    if (!readingFonts) return;
    readingFonts.faces.forEach(face => document.fonts.delete(face));
    readingFonts = null;
  }
