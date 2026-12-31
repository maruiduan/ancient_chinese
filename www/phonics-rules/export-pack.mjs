// Run with node from the checkout. Keep the portable pack free of executable code.
import { writeFile } from 'node:fs/promises';
import { items } from './curriculum.js';

const lines = items.map(item => JSON.stringify(item));
await writeFile(new URL('./packs/phonics-rules.json', import.meta.url), '[\n' + lines.join(',\n') + '\n]\n');
