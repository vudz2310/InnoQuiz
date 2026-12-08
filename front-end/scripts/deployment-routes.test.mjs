import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const config=JSON.parse(await readFile(new URL('../../vercel.json',import.meta.url),'utf8'));
assert.ok(config.services['front-end'].rewrites?.some(rule=>rule.source==='/(.*)'&&rule.destination==='/index.html'),'The frontend service itself needs an SPA fallback for direct room/login URLs');
assert.equal(config.rewrites.find(rule=>rule.source==='/v1/(.*)').destination.service,'quiz-backend');
console.log('Frontend deep-link fallback and separate API routing are configured.');
