// Generate a disposable loopback nginx prefix using the same location rules as deployment.
// Usage: node scripts/prepare-audit-nginx.mjs <new-directory> <mime.types> [local-book.pdf]
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const repo=fileURLToPath(new URL('../../',import.meta.url));
const [directory,mimeTypes,pdf]=process.argv.slice(2);
if(!directory || !mimeTypes)throw new Error('Expected a new output directory and the nginx mime.types path.');
const out=path.resolve(directory);
const quoted=file=>{
  const value=path.resolve(file).replaceAll('\\','/');
  if (/["$\r\n]/.test(value))throw new Error('Unsupported character in nginx fixture path.');
  return '"'+value+'"';
};
await mkdir(out); // Never overwrite a running installation.
await mkdir(path.join(out,'logs'));
await mkdir(path.join(out,'temp'));
const deploy=path.join(repo,'deploy/nginx');
let locations=(await readFile(path.join(deploy,'peerup-site.conf'),'utf8')).replaceAll('127.0.0.1:8080','127.0.0.1:18753');
if(pdf){
  const config=path.join(out,'fixture-config.js');
  await writeFile(config,"window.PEERUP_CONFIG={statisticsPdfUrl:'/qa-book.pdf'};\n");
  locations=locations.replace('location = /peerup-config.js {','location = /peerup-config.js { alias '+quoted(config)+';');
}
await writeFile(path.join(out,'site.conf'),locations);
await writeFile(path.join(out,'nginx.conf'),`events {}
http {
  include ${quoted(mimeTypes)};
  include ${quoted(path.join(deploy,'peerup-mjs.conf'))};
  server {
    listen 127.0.0.1:18752;
    root ${quoted(path.join(repo,'prototype/dist/client'))};
    location /api/ { proxy_pass http://127.0.0.1:18753; }
    ${pdf ? 'location = /qa-book.pdf { alias '+quoted(pdf)+'; }' : ''}
    include site.conf;
  }
  server {
    listen 127.0.0.1:18752;
    server_name www.peerup.test;
    include ${quoted(path.join(deploy,'peerup-www-redirect.conf'))};
  }
}
`);
console.log(out);
