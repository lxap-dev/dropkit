import { fitSize, pdf, readMetadata, size, uniqueNames, zip } from './core.js';

const $ = (id) => document.getElementById(id);
const EXT = { 'image/jpeg': '.jpg', 'image/webp': '.webp', 'image/png': '.png' };
let items = [], run = 0;

const el = (tag, text, className) => { const e = document.createElement(tag); if (text) e.textContent = text; if (className) e.className = className; return e; };
const say = (text, bad) => { $('status').textContent = text; $('status').className = bad ? 'status bad' : 'status'; };
const save = (blob, name) => { const a = el('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };

/** Draws the photo again from its pixels. Nothing but the picture survives this. */
async function render(bitmap, type, edge, quality, scale = 1) {
  const f = Math.min(1, edge ? edge / Math.max(bitmap.width, bitmap.height) : 1) * scale;
  const canvas = new OffscreenCanvas(Math.max(1, Math.round(bitmap.width * f)), Math.max(1, Math.round(bitmap.height * f)));
  const ctx = canvas.getContext('2d');
  if (type === 'image/jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await canvas.convertToBlob({ type, quality });
  if (blob.type !== type) throw new Error('This browser cannot write that format.');
  return Object.assign(blob, { width: canvas.width, height: canvas.height });
}

async function convert(item, { format, limit, edge }) {
  const type = format || (EXT[item.file.type] ? item.file.type : 'image/png');
  const bitmap = await createImageBitmap(item.file);
  try {
    if (!limit) return await render(bitmap, type, edge, 0.85);
    const small = await fitSize((q, s) => render(bitmap, type, edge, q, s), limit * 1000);
    if (!small) throw new Error('Could not get it that small.');
    return small;
  } finally { bitmap.close(); }
}

async function update() {
  const mine = ++run, options = { format: $('format').value, limit: Number($('limit').value), edge: Number($('edge').value) };
  for (const b of ['save', 'pdf']) $(b).disabled = true;
  for (const [i, item] of items.entries()) {
    say(`Working on ${i + 1} of ${items.length}`);
    let blob, error;
    try { blob = await convert(item, options); } catch (e) { error = e.name === 'InvalidStateError' ? 'This browser cannot open that picture.' : e.message; }
    if (mine !== run) return;
    Object.assign(item, { blob, error });
    show(item);
  }
  if (!items.length) return say('');
  const good = items.filter((i) => i.blob), before = good.reduce((s, i) => s + i.file.size, 0), after = good.reduce((s, i) => s + i.blob.size, 0);
  const names = uniqueNames(good.map((i) => i.file.name.replace(/\.[^.]*$/, '') + EXT[i.blob.type]));
  good.forEach((i, k) => { i.name = names[k]; });
  for (const b of ['save', 'pdf']) $(b).disabled = !good.length;
  const places = items.filter((i) => i.leak.lat !== undefined).length;
  say(`${good.length} ${good.length === 1 ? 'photo' : 'photos'} ready, ${size(before)} before, ${size(after)} now.${places ? ` Removed the location from ${places}.` : ''}`);
}

function show(item) {
  const { blob, error, file, leak, row } = item;
  const text = el('div');
  text.append(el('p', file.name, 'name'));
  const facts = [leak.lat !== undefined && `location ${leak.lat}, ${leak.lon}`, leak.camera, leak.date].filter(Boolean);
  if (error) text.append(el('p', error, 'status bad'));
  else if (facts.length) text.append(el('p', facts.join(', '), 'leak'));
  const sizes = el('p', '', 'sizes');
  if (blob) sizes.append(el('b', size(blob.size)), `from ${size(file.size)}, ${blob.width} × ${blob.height}`);
  const button = el('button', 'Save');
  button.disabled = !blob; button.setAttribute('aria-label', `Save ${file.name}`);
  button.onclick = () => save(item.blob, item.name ?? file.name);
  row.replaceChildren(item.img, text, sizes, button);
}

async function add(files) {
  const pictures = [...files].filter((f) => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name));
  if (!pictures.length) return say('These are not pictures.', true);
  document.body.classList.add('small');
  for (const file of pictures) {
    const img = el('img'); img.alt = ''; img.src = URL.createObjectURL(file);
    // Metadata sits at the start of JPEG files, but can be at the end of PNG and WebP files.
    const item = { file, img, row: el('li'), leak: readMetadata(new Uint8Array(await file.arrayBuffer())) };
    items.push(item); $('list').append(item.row); show(item);
  }
  $('clear').disabled = false;
  update();
}

const bytes = async (blob) => new Uint8Array(await blob.arrayBuffer());
$('files').onchange = (e) => { add(e.target.files); e.target.value = ''; };
for (const id of ['format', 'limit', 'edge']) $(id).onchange = update;
$('save').onclick = async () => {
  const good = items.filter((i) => i.blob);
  if (good.length === 1) return save(good[0].blob, good[0].name);
  save(zip(await Promise.all(good.map(async (i) => ({ name: i.name, bytes: await bytes(i.blob) })))), 'dropkit.zip');
};
$('pdf').onclick = async () => {
  say('Making the PDF');
  const pages = [];
  for (const { blob } of items) {
    if (!blob) continue;
    const bitmap = blob.type === 'image/jpeg' ? null : await createImageBitmap(blob), jpeg = bitmap ? await render(bitmap, 'image/jpeg', 0, 0.9) : blob;
    bitmap?.close();
    pages.push({ bytes: await bytes(jpeg), width: jpeg.width, height: jpeg.height });
  }
  save(pdf(pages), 'photos.pdf');
  say(`PDF with ${pages.length} ${pages.length === 1 ? 'page' : 'pages'} saved.`);
};
$('clear').onclick = () => { run++; items.forEach((i) => URL.revokeObjectURL(i.img.src)); items = []; $('list').replaceChildren(); document.body.classList.remove('small'); for (const b of ['save', 'pdf', 'clear']) $(b).disabled = true; say(''); };
addEventListener('dragover', (e) => { e.preventDefault(); $('drop').classList.add('over'); });
addEventListener('dragleave', (e) => { if (!e.relatedTarget) $('drop').classList.remove('over'); });
addEventListener('drop', (e) => { e.preventDefault(); $('drop').classList.remove('over'); if (e.dataTransfer.files.length) add(e.dataTransfer.files); });
addEventListener('paste', (e) => { if (e.clipboardData.files.length) add(e.clipboardData.files); });
