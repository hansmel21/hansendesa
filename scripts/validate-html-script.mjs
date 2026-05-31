import fs from 'node:fs';
import path from 'node:path';

const htmlPath=path.resolve('liga_endesa_manager.html');
const html=fs.readFileSync(htmlPath,'utf8');
const match=html.match(/<script>([\s\S]*?)<\/script>/);

if(!match)throw new Error('Inline script not found.');

new Function(match[1]);
console.log('Inline script parsed successfully.');
