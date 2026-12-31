import test from 'node:test';
import assert from 'node:assert/strict';
import { validatePreset } from '../src/lib/presets.mjs';

const snapshot = () => ({ version: 1, id: 'test', name: 'Cozy', files: [], settings: {
  theme: 'custom-lab', values: ['#243244', '#71d6ff', '#f2fbff', '#111827', '#253b55', 'diagonal', 'medium', 'round', 'system'],
  scales: [], positions: [], width: '962', height: '661', platform: 'win32',
} });
test('preset accepts a theme without companions', () => {
  const p = snapshot(); assert.equal(validatePreset(p, ['custom-lab']), p);
});
test('preset preserves three companion sizes and positions', () => {
  const p = snapshot();
  p.files = [1, 2, 3].map(i => new File(['GIF89a'], `${i}.gif`, { type: 'image/gif' }));
  p.settings.scales = ['110', '230', '290'];
  p.settings.positions = [{x: 0, y: 100}, {x: 50, y: 50}, {x: 90, y: 10}];
  assert.equal(validatePreset(p, ['custom-lab']), p);
  p.settings.positions[0].x = NaN;
  assert.throws(() => validatePreset(p, ['custom-lab']));
});
test('preset rejects incompatible and malformed snapshots', () => {
  for (const mutate of [p => p.version = 2, p => p.settings.theme = 'unknown',
    p => p.settings.values[0] = 'url(file:///x)', p => p.settings.values[8] = 'bad-font',
    p => p.settings.width = 'Infinity', p => p.name = '', p => p.files = [{name: 'fake.gif'}]]) {
    const p = snapshot(); mutate(p); assert.throws(() => validatePreset(p, ['custom-lab']));
  }
});

test('preset rejects sparse arrays and empty image data', () => {
  for (const mutate of [p => { delete p.settings.values[0]; },
    p => { p.files = new Array(1); p.settings.scales = ['170']; p.settings.positions = [{x: 50, y: 50}]; },
    p => { p.files = [new File([], 'empty.gif', {type: 'image/gif'})]; p.settings.scales = ['170']; p.settings.positions = [{x: 50, y: 50}]; }]) {
    const p = snapshot(); mutate(p); assert.throws(() => validatePreset(p, ['custom-lab']));
  }
});
