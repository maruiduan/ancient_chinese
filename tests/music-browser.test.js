'use strict';
const test = require('node:test');
const { execFileSync } = require('node:child_process');

// The regression job discovers tests/*.test.js. Keep local unit-only runs
// independent of Chrome and let the CDP suite manage its own browser profile.
test('Music Workshop interactions and responsive layouts in Chrome', {
  skip: !process.env.CI && 'Run node tests/e2e/music.cjs locally',
}, () => {
  execFileSync(process.execPath, [require.resolve('./e2e/music.cjs')], { stdio: 'inherit' });
});
