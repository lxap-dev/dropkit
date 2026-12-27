export const PAGES = [
  {
    slug: 'compress-photo-to-200kb',
    title: 'Compress a photo to 200 KB (or 50, 100, 500 KB) without uploading it',
    description: 'Get a JPEG just under the limit of an application form. Choose 50, 100, 200, 250 or 500 KB. Free, and the photo stays on your device.',
    h1: 'Get your photo under 200 KB.',
    lead: 'For forms that refuse your picture because the file is too large. Drop it here and save the result. Your photo is not uploaded.',
    swap: [['<option value="200">', '<option value="200" selected>'], ['<option value="image/jpeg">', '<option value="image/jpeg" selected>']],
    body: `
<h2>A different limit?</h2>
<p>Change “Largest file size” above. The new file always stays below the number you choose. A KB is counted as 1000 bytes here, so the result also passes forms that count 1024.</p>
<h2>What happens to the quality</h2>
<p>dropkit looks for the best JPEG quality that still fits. Only if low quality is not enough does it also make the picture smaller. A normal phone photo at 200 KB usually looks fine on a screen, but do not print it large. Keep the original.</p>
<h2>If the form still says no</h2>
<ul>
<li><b>Wrong format:</b> many forms only take JPEG. That is already chosen above.</li>
<li><b>Exact pixels:</b> some passport and visa forms want a fixed size such as 600&nbsp;×&nbsp;600. dropkit does not crop, so crop the photo first, then shrink it here.</li>
<li><b>Too small:</b> a few forms also have a minimum size. Choose a higher limit.</li>
</ul>`,
  },
  {
    slug: 'remove-location-from-photo',
    title: 'Remove the location from a photo, and see what it gives away',
    description: 'See the GPS position, camera and date hidden in a photo and save a copy without them. Runs in your browser, nothing is uploaded.',
    h1: 'See where your photo says you were.',
    lead: 'Phones can write the exact place into every picture. Drop a photo to see what is inside, and save a copy without it.',
    body: `
<h2>What is hidden in a photo</h2>
<p>Often the GPS position, the time, and the camera or phone. Anyone who gets the original file can read it. If the picture was taken at home, that is your address.</p>
<h2>How to check that it is gone</h2>
<p>Save the cleaned photo, then drop the saved copy here. No “Removed” line means that no location, camera or date was found in it.</p>
<h2>Without this page</h2>
<ul>
<li><b>Windows:</b> right-click the photo, Properties, Details, “Remove Properties and Personal Information”.</li>
<li><b>iPhone:</b> when you share a photo, tap Options at the top and switch Location off.</li>
<li><b>For new photos:</b> turn off location for the camera app in the settings of your phone.</li>
</ul>
<h2>What this cannot do</h2>
<p>It does not change the picture itself. A street sign, a house number or a view from your window still shows where you are. HEIC photos from iPhones only open here in Safari.</p>`,
  },
  {
    slug: 'photos-to-pdf',
    title: 'Turn photos into one PDF without uploading them',
    description: 'Put JPEG, PNG or WebP pictures into one A4 PDF, one photo per page. For receipts, homework and ID copies. Nothing is uploaded.',
    h1: 'Put your photos into one PDF.',
    lead: 'For receipts, homework or a copy of your ID. Choose the pictures, then “Make a PDF”. They stay on your device.',
    swap: [['id="save" class="main"', 'id="save"'], ['id="pdf"', 'id="pdf" class="main"']],
    body: `
<h2>What you get</h2>
<p>An A4 PDF with one photo per page. Wide photos get a page in landscape. The pages have the same order as the list, so add the photos in the order you want them.</p>
<h2>PDF too large to send?</h2>
<p>Set “Longest side” to 1920 px and “Largest file size” to 500 KB before you make it. Ten photos then stay at about 5 MB, and normal text on a page is still readable.</p>
<h2>Why not just any website?</h2>
<p>Many converters send your files to a server. With an ID or a bank letter you may not want that. This page is not allowed to open any connection, and your browser enforces it. You can also switch off your internet after the page has loaded, it still works.</p>
<h2>What this cannot do</h2>
<p>The PDF contains pictures, not text. You cannot search it or copy words out of it.</p>`,
  },
];
