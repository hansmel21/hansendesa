import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const currentFile = fileURLToPath(import.meta.url);
const currentDir = path.dirname(currentFile);
const rootDir = path.resolve(currentDir, '..');
const sourcePath = path.join(rootDir, 'liga_endesa_manager.html');
const targetDir = path.join(rootDir, 'src');
const targetPath = path.join(targetDir, 'ligaEndesaHtml.js');

const html = await readFile(sourcePath, 'utf8');
const output = `const LIGA_ENDESA_HTML = ${JSON.stringify(html)};\n\nexport default LIGA_ENDESA_HTML;\n`;

await mkdir(targetDir, { recursive: true });
await writeFile(targetPath, output, 'utf8');

console.log(`Synced ${path.basename(sourcePath)} -> ${path.relative(rootDir, targetPath)}`);
