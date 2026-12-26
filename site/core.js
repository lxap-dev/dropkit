const ascii = (b, at, n) => String.fromCharCode(...b.subarray(at, at + n));

/** Finds the EXIF block of a JPEG, PNG or WebP file. */
function exifBlock(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (b[0] === 0xff && b[1] === 0xd8) {
    for (let at = 2; at + 4 < b.length && b[at] === 0xff && b[at + 1] !== 0xda; at += 2 + v.getUint16(at + 2))
      if (b[at + 1] === 0xe1 && ascii(b, at + 4, 4) === 'Exif') return b.subarray(at + 10, at + 2 + v.getUint16(at + 2));
  } else if (ascii(b, 1, 3) === 'PNG') {
    for (let at = 8; at + 12 <= b.length; at += 12 + v.getUint32(at)) if (ascii(b, at + 4, 4) === 'eXIf') return b.subarray(at + 8, at + 8 + v.getUint32(at));
  } else if (ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WEBP') {
    for (let at = 12; at + 8 <= b.length; at += 8 + v.getUint32(at + 4, true) + (v.getUint32(at + 4, true) % 2))
      if (ascii(b, at, 4) === 'EXIF') { const d = b.subarray(at + 8, at + 8 + v.getUint32(at + 4, true)); return ascii(d, 0, 4) === 'Exif' ? d.subarray(6) : d; }
  }
}

/** Reads what a photo gives away: { camera, date, lat, lon }. Returns {} if there is nothing or the data is damaged. */
export function readMetadata(bytes) {
  try {
    const d = exifBlock(bytes);
    if (!d) return {};
    const v = new DataView(d.buffer, d.byteOffset, d.byteLength), le = d[0] === 0x49;
    const dir = (at) => {
      const tags = {};
      for (let i = 0, n = v.getUint16(at, le); i < n; i++) {
        const e = at + 2 + i * 12, type = v.getUint16(e + 2, le), count = v.getUint32(e + 4, le);
        const size = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 }[type] ?? 1;
        const p = size * count > 4 ? v.getUint32(e + 8, le) : e + 8;
        if (type === 2) tags[v.getUint16(e, le)] = ascii(d, p, count).replace(/\0.*$/s, '').trim();
        else if (type === 5) tags[v.getUint16(e, le)] = Array.from({ length: Math.min(count, 3) }, (_, k) => v.getUint32(p + k * 8, le) / v.getUint32(p + k * 8 + 4, le));
        else if (type === 4) tags[v.getUint16(e, le)] = v.getUint32(p, le);
      }
      return tags;
    };
    const main = dir(v.getUint32(4, le)), out = {};
    const make = main[0x10f] ?? '', model = main[0x110] ?? '';
    if (make || model) out.camera = model.startsWith(make) ? model : `${make} ${model}`.trim();
    const date = (main[0x8769] && dir(main[0x8769])[0x9003]) || main[0x132];
    if (date) out.date = date.replace(/^(\d+):(\d+):/, '$1-$2-');
    const gps = main[0x8825] ? dir(main[0x8825]) : {};
    if (gps[2]?.length === 3 && gps[4]?.length === 3) {
      const deg = ([a, b, c], ref) => Number(((a + b / 60 + c / 3600) * (/[SW]/.test(ref) ? -1 : 1)).toFixed(5));
      const lat = deg(gps[2], gps[1]), lon = deg(gps[4], gps[3]);
      if (Number.isFinite(lat) && Number.isFinite(lon)) Object.assign(out, { lat, lon });
    }
    return out;
  } catch { return {}; }
}

const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
export const crc32 = (b) => { let c = ~0; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };

/** Packs files ({ name, bytes }) into a ZIP without compression; images are compressed already. */
export function zip(files) {
  const local = [], central = [], enc = new TextEncoder();
  let offset = 0;
  for (const { name, bytes } of files) {
    const n = enc.encode(name), crc = crc32(bytes);
    const head = (sig, extra) => {
      const v = new DataView(new ArrayBuffer(extra ? 46 : 30));
      let at = 0;
      const u16 = (x) => { v.setUint16(at, x, true); at += 2; }, u32 = (x) => { v.setUint32(at, x, true); at += 4; };
      u32(sig); if (extra) u16(20); u16(20); u16(0x800); u16(0); u16(0); u16(0x21); u32(crc); u32(bytes.length); u32(bytes.length); u16(n.length); u16(0);
      if (extra) { u16(0); u16(0); u16(0); u32(0); u32(offset); }
      return new Uint8Array(v.buffer);
    };
    local.push(head(0x04034b50), n, bytes);
    central.push(head(0x02014b50, true), n);
    offset += 30 + n.length + bytes.length;
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
  end.setUint32(12, central.reduce((s, p) => s + p.length, 0), true); end.setUint32(16, offset, true);
  return new Blob([...local, ...central, end.buffer], { type: 'application/zip' });
}

/** Builds a PDF with one JPEG ({ bytes, width, height }) per A4 page, turned to fit the picture. */
export function pdf(images) {
  const parts = [], offsets = [], enc = new TextEncoder();
  let size = 0;
  const add = (p) => { const b = typeof p === 'string' ? enc.encode(p) : p; parts.push(b); size += b.length; };
  const obj = (n, ...body) => { offsets[n] = size; add(`${n} 0 obj\n`); body.forEach(add); add('\nendobj\n'); };
  add('%PDF-1.4\n%\u00e2\u00e3\n');
  obj(1, '<</Type/Catalog/Pages 2 0 R>>');
  obj(2, `<</Type/Pages/Count ${images.length}/Kids[${images.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`);
  images.forEach(({ bytes, width, height }, i) => {
    const n = 3 + i * 3, [pw, ph] = width > height ? [842, 595] : [595, 842];
    const scale = Math.min((pw - 48) / width, (ph - 48) / height), w = width * scale, h = height * scale;
    const draw = `q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${((pw - w) / 2).toFixed(2)} ${((ph - h) / 2).toFixed(2)} cm /I Do Q`;
    obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${pw} ${ph}]/Resources<</XObject<</I ${n + 2} 0 R>>>>/Contents ${n + 1} 0 R>>`);
    obj(n + 1, `<</Length ${draw.length}>>stream\n${draw}\nendstream`);
    obj(n + 2, `<</Type/XObject/Subtype/Image/Width ${width}/Height ${height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${bytes.length}>>stream\n`, bytes, '\nendstream');
  });
  const start = size;
  add(`xref\n0 ${offsets.length}\n0000000000 65535 f \n${offsets.slice(1).map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer<</Size ${offsets.length}/Root 1 0 R>>\nstartxref\n${start}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}

/** Finds the best quality whose file stays under `limit` bytes; makes the picture smaller if quality alone is not enough. */
export async function fitSize(encode, limit) {
  for (let scale = 1; scale > 0.05; scale *= 0.75) {
    let best, low = 0.3, high = 0.95;
    const top = await encode(high, scale);
    if (top.size <= limit) return top;
    const floor = await encode(low, scale);
    if (floor.size > limit) continue;
    best = floor;
    for (let i = 0; i < 6; i++) {
      const q = (low + high) / 2, blob = await encode(q, scale);
      if (blob.size <= limit) { best = blob; low = q; } else high = q;
    }
    return best;
  }
  return null;
}

/** Gives every file its own name: a.jpg, a-2.jpg, ... */
export function uniqueNames(names) {
  const used = new Set();
  return names.map((name) => {
    const [, base, ext] = name.match(/^(.*?)(\.[^.]*)?$/);
    let out = name;
    for (let i = 2; used.has(out.toLowerCase()); i++) out = `${base}-${i}${ext ?? ''}`;
    used.add(out.toLowerCase());
    return out;
  });
}

export const size = (n) => n < 1000 ? `${n} B` : n < 1e6 ? `${(n / 1e3).toFixed(n < 1e4 ? 1 : 0)} KB` : `${(n / 1e6).toFixed(1)} MB`;
