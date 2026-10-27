import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { transformSync } from '@babel/core';

const sourceDir = new URL('../src/', import.meta.url).pathname.replace(/^\/(?=[A-Za-z]:)/, '');
const keys = new Set();
const add = value => {
  const key = value.replace(/\s+/g, ' ').trim();
  if (/[А-Яа-яЁё]/.test(key)) keys.add(key);
};

for (const filename of readdirSync(sourceDir).filter(name => /\.[jt]sx?$/.test(name)
  && !name.startsWith('i18n') && !name.startsWith('LanguageSwitcher')
  && name !== 'notificationText.js')) {
  transformSync(readFileSync(join(sourceDir, filename), 'utf8'), {
    filename, babelrc: false, configFile: false,
    parserOpts: { sourceType: 'module', plugins: ['jsx'] },
    plugins: [() => ({ visitor: {
      StringLiteral(path) { add(path.node.value); },
      JSXText(path) { add(path.node.value); },
      TemplateLiteral(path) {
        add(path.node.quasis.map((part, index) => part.value.cooked
          + (index < path.node.expressions.length ? `{${index}}` : '')).join(''));
      },
    } })],
  });
}

process.stdout.write(JSON.stringify([...keys].sort((a, b) => a.localeCompare(b, 'ru')), null, 2));
