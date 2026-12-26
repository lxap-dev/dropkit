# dropkit

**Drop photos. Get them small and clean.**

▶ **[Watch the 30-second video](https://youtube.com/shorts/8Z7ZYdMOI_U)**

![dropkit with two photos, one had its location removed](site/preview.png)

**[Open dropkit in your browser](https://lxap-dev.github.io/dropkit/)**, nothing to install, works on phones.

- **Fits upload limits.** Choose "250 KB" and every photo comes out just below it, at the best quality that fits.
- **Removes what photos give away.** It shows you the location, camera and date it found, and writes the picture without them.
- **Converts** between JPEG, PNG and WebP, and makes pictures smaller.
- **Saves everything at once** as a ZIP, or as one PDF with a photo per page.

## Your photos stay with you

The page has a rule that forbids it to open any connection (`connect-src 'none'`, see [index.html](site/index.html)). Your browser enforces it.

## Good to know

- HEIC photos from iPhones only open in Safari. That depends on the browser, not on dropkit.
- Animated GIF and WebP files become a still picture.
- It reads location and camera from JPEG, PNG and WebP files. Whatever else is hidden in a file is removed too, but not shown.

## Run it yourself

There is no build step and there are no dependencies. Serve the `site` folder with any web server, for example:

```sh
npx http-server site
```

Tests: `npm test` (Node.js 22 or newer).

[MIT](LICENSE) · made by [Lxap](https://github.com/lxap-dev)
