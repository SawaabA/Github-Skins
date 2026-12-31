import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('toolbar ancestors do not establish a containing block for fixed foldouts', () => {
  const css = readFileSync(new URL('../themes/core.css', import.meta.url), 'utf8');
  for (const selector of ['#desktop-app-toolbar', '#desktop-app-title-bar', '.toolbar-dropdown']) {
    const blocks = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(match => match[1].split(',').some(part => part.trim() === `body.theme-dark ${selector}`));
    assert.ok(blocks.length, selector);
    for (const [, , declarations] of blocks) {
      for (const [, property, value] of declarations.matchAll(/(?:^|[;\n])\s*(backdrop-filter|filter|transform|perspective)\s*:\s*([^;]+)/g)) {
        assert.equal(value.trim(), 'none', `${selector} must not apply ${property}`);
      }
    }
  }
});
