import { cp, mkdir } from 'node:fs/promises';
import path from 'node:path';

const source = path.resolve('node_modules/pdfjs-dist/wasm');
const destination = path.resolve('public/pdfjs/wasm');
await mkdir(destination, { recursive: true });
await cp(source, destination, { recursive: true, force: true });
