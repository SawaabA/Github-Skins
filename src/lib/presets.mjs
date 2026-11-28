// Shared validation for locally persisted snapshots. No installation side effects.
export function validatePreset(preset, themeIds) {
  const fail = () => { throw new Error('This preset is incomplete or incompatible.'); };
  const dense = value => Array.isArray(value) && Array.from({ length: value.length }, (_, i) => Object.hasOwn(value, i)).every(Boolean);
  if (!preset || preset.version !== 1 || typeof preset.id !== 'string' ||
      typeof preset.name !== 'string' || !preset.name.trim() || preset.name.length > 60) fail();
  const s = preset.settings;
  if (!s || !themeIds.includes(s.theme) || !dense(s.values) || s.values.length !== 9) fail();
  if (!s.values.slice(0, 5).every(value => typeof value === 'string' && /^#[\da-f]{6}$/i.test(value))) fail();
  [['down', 'diagonal', 'across', 'radial'], ['soft', 'medium', 'strong'],
    ['square', 'soft', 'round', 'bubble'], ['system', 'rounded', 'serif', 'mono']]
    .forEach((allowed, index) => { if (!allowed.includes(s.values[index + 5])) fail(); });
  if (!['win32', 'darwin'].includes(s.platform) || !Number.isFinite(Number(s.width)) ||
      !Number.isFinite(Number(s.height)) || Number(s.width) < 640 || Number(s.width) > 2560 ||
      Number(s.height) < 480 || Number(s.height) > 1600) fail();
  if (!dense(preset.files) || preset.files.length > 3 || !dense(s.scales) ||
      !dense(s.positions) || s.scales.length !== preset.files.length || s.positions.length !== preset.files.length) fail();
  preset.files.forEach((file, index) => {
    if (!(file instanceof Blob) || !['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type) ||
        file.size === 0 || file.size > 12 * 1024 * 1024 || typeof file.name !== 'string') fail();
    if (!['110', '170', '230', '290'].includes(s.scales[index])) fail();
    const p = s.positions[index];
    if (!p || ![p.x, p.y].every(value => Number.isFinite(value) && value >= 0 && value <= 100)) fail();
  });
  return preset;
}
