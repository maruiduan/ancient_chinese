// Keep the WebGL canvas (and Three's restore listener) even while the active
// lab is using paper. A context cannot change type once it has been created.
let shared;

export async function studio(stage) {
  const { signal } = stage;

  function paper() {
    if (signal.aborted) return;
    stage.cleanup?.();
    stage.cleanup = null;
    stage.gl = false;
    if (stage.canvas.dataset.renderer !== '2d') stage.replaceCanvas().dataset.renderer = '2d';
    stage.paint = stage.paper;
    stage.onRenderer?.();
    stage.drawNow();
  }

  // Planar labs never request WebGL, even if a solids context already exists.
  if (!stage.build || new URLSearchParams(location.search).get('renderer') === '2d') return paper();
  if (!shared) {
    const canvas = stage.canvas.dataset.renderer ? document.createElement('canvas') : stage.canvas;
    // Remain interactive while the optional local modules load.
    paper();
    try {
      const T = await import('../shared/three/three.module.js');
      const { openStudio } = await import('./draw.js');
      if (signal.aborted) return;
      shared = openStudio(T,canvas);
    } catch {
      // A failed constructor can leave the detached canvas bound to WebGL.
      return;
    }
    if (!shared) return;
  }

  const source = shared;
  function recover() {
    paper();
    if (!source.lost()) {
      source.dispose();
      shared = null;
    }
  }
  function render() {
    if (source.lost()) return paper();
    try {
      const bench = source.mount();
      stage.cleanup = bench.dispose;
      const paint = stage.build(bench);
      stage.gl = true;
      stage.replaceCanvas(source.canvas).dataset.renderer = 'webgl';
      stage.paint = (_,w,h,dpr) => {
        if (source.lost()) return paper();
        // A context can also disappear during a frame, before the browser
        // dispatches webglcontextlost.
        try { bench.render(w,h,dpr,paint); }
        catch { recover(); }
      };
    } catch {
      return recover();
    }
    stage.onRenderer?.();
    stage.drawNow();
  }

  source.canvas.addEventListener('webglcontextlost',event => {
    event.preventDefault();
    paper();
  },{ signal });
  source.canvas.addEventListener('webglcontextrestored',render,{ signal });
  render();
}
