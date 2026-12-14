const { chromium } = require('@playwright/test');
const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  for (const id of process.argv.slice(2)) {
    const data = 'data:image/png;base64,' + fs.readFileSync(`/tmp/gen/${id}.png`).toString('base64');
    const out = await p.evaluate(async (src) => {
      const img = new Image(); img.src = src; await img.decode();
      const c = document.createElement('canvas'); c.width = 1920; c.height = Math.round(1920 * img.height / img.width);
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/webp', 0.8);
    }, data);
    fs.writeFileSync(`/home/oswin/projects/ChristmasRetro/public/img/${id}.webp`, Buffer.from(out.split(',')[1], 'base64'));
    console.log(id);
  }
  await b.close();
})();
