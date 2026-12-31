'use strict';
const test = require('node:test');
const { execFileSync } = require('node:child_process');

// CI runs the full suite in its own Chrome step. Unit-only runs don't
// require Chrome unless explicitly requested.
test('Music and rhythm interactions and responsive layouts in Chrome', {
  skip: process.env.RUN_MUSIC_BROWSER !== '1' && 'Run node tests/e2e/music.cjs locally',
}, () => {
  execFileSync(process.execPath, [require.resolve('./e2e/music.cjs')], { stdio: 'inherit' });
});
