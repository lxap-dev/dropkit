import assert from 'node:assert/strict';
import test from 'node:test';
import { crc32, fitSize, pdf, readMetadata, uniqueNames, zip } from '../site/core.js';

/** A tiny TIFF block with camera, date and GPS, in both byte orders. */
function tiff(le) {
  const v = new DataView(new ArrayBuffer(400)), b = new Uint8Array(v.buffer);
  const text = (at, s) => b.set(new TextEncoder().encode(s), at);
  const tag = (at, id, type, count, value) => { v.setUint16(at, id, le); v.setUint16(at + 2, type, le); v.setUint32(at + 4, count, le); value === undefined || v.setUint32(at + 8, value, le); };
  text(0, le ? 'II' : 'MM'); v.setUint16(2, 42, le); v.setUint32(4, 8, le);
  v.setUint16(8, 4, le);
  tag(10, 0x10f, 2, 6, 200); text(200, 'Canon\0');
  tag(22, 0x110, 2, 10, 210); text(210, 'Canon R50\0');
  tag(34, 0x132, 2, 20, 220); text(220, '2026:12:24 18:00:00\0');
  tag(46, 0x8825, 4, 1, 100);
  v.setUint16(100, 4, le);
  tag(102, 1, 2, 2); text(110, 'N'); tag(114, 2, 5, 3, 250); tag(126, 3, 2, 2); text(134, 'W'); tag(138, 4, 5, 3, 280);
  [[51, 1], [3, 1], [0, 1], [13, 1], [44, 1], [2400, 100]].forEach(([n, d], i) => { v.setUint32((i < 3 ? 250 : 256) + i * 8, n, le); v.setUint32((i < 3 ? 254 : 260) + i * 8, d, le); });
  return b;
}
const jpeg = (t) => { const b = new Uint8Array(t.length + 14); b.set([0xff, 0xd8, 0xff, 0xe1, (t.length + 8) >> 8, (t.length + 8) & 255, 69, 120, 105, 102, 0, 0]); b.set(t, 12); b.set([0xff, 0xda], t.length + 12); return b; };

test('reads camera, date and place from a photo', () => {
  for (const le of [true, false]) assert.deepEqual(readMetadata(jpeg(tiff(le))), { camera: 'Canon R50', date: '2026-12-24 18:00:00', lat: 51.05, lon: -13.74 });
});
test('damaged or unknown files give no metadata and no error', () => {
  const full = jpeg(tiff(true));
  for (let n = 0; n < full.length; n += 7) assert.ok(readMetadata(full.slice(0, n)));
  assert.deepEqual(readMetadata(new TextEncoder().encode('hello')), {});
});
test('crc32 matches the published check value', () => assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926));
test('zip has the right layout', async () => {
  const b = new Uint8Array(await zip([{ name: 'ä.txt', bytes: new Uint8Array([65]) }, { name: 'b.txt', bytes: new Uint8Array() }]).arrayBuffer());
  const v = new DataView(b.buffer);
  assert.equal(v.getUint32(0, true), 0x04034b50);
  assert.equal(v.getUint32(b.length - 22, true), 0x06054b50);
  assert.equal(v.getUint32(v.getUint32(b.length - 6, true), true), 0x02014b50);
});
test('every pdf object is where the table says', async () => {
  const image = { bytes: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]), width: 200, height: 100 };
  const s = Buffer.from(await pdf([image, image]).arrayBuffer()).toString('latin1');
  const rows = [...s.matchAll(/^(\d{10}) 00000 n $/gm)];
  assert.equal(rows.length, 8);
  rows.forEach((r, i) => assert.ok(s.startsWith(`${i + 1} 0 obj`, Number(r[1]))));
  assert.ok(s.startsWith('xref', Number(s.match(/startxref\n(\d+)/)[1])));
});
test('fitSize stays under the limit and shrinks only if needed', async () => {
  const encode = async (q, scale) => ({ size: Math.round(100000 * q * scale * scale), scale });
  const a = await fitSize(encode, 60000);
  assert.ok(a.size <= 60000 && a.size > 57000 && a.scale === 1);
  const b = await fitSize(encode, 10000);
  assert.ok(b.size <= 10000 && b.scale < 1);
  assert.equal(await fitSize(async () => ({ size: 9 }), 5), null);
});
test('names stay unique', () => assert.deepEqual(uniqueNames(['a.jpg', 'A.jpg', 'a.jpg', 'b']), ['a.jpg', 'A-2.jpg', 'a-3.jpg', 'b']));
