// No network or package installation. Run from any directory with Node 20+.
import { readFileSync as read, mkdirSync, copyFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const txt = file => read(file, 'utf8').replaceAll('\r\n','\n');
const data = file => `data:image/${file.split('.').pop() === 'jpg' ? 'jpeg' : 'webp'};base64,${read(file).toString('base64')}`;
const images = JSON.parse(txt('photos.json'));
const script = (text,id) => `<script${id?" id="+id:""}>${text.replaceAll("</script>", "<\\/script>")}</script>`;
const css = txt('vendor/leaflet.css') + '\n' + txt('style.css') + '\n' + txt('journey.css');
const leaflet = txt('vendor/leaflet.js').replace(/\/\/# sourceMappingURL=.*/, '');
const licenses = txt('../LICENSE') + '\n' + txt('vendor/Leaflet-LICENSE.txt') + '\n' + txt('vendor/gcoord-LICENSE.txt');
const base = `<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#132d3b">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(txt('mark.svg'))}">
<style>${css}</style>
<!-- ${licenses} -->
<title>TripCanvas · 旅行网站生成器</title>
<meta name="description" content="从一份行程生成可离线分享的旅行网页。Interactive itineraries, maps, photos and print in one HTML file.">
</head><body><div id="root"></div>${script(leaflet,'leafletLib')}${script(['vendor/gcoord.js','journey.js','reader.js'].map(txt).join('\n;\n'),'readerLib')}`;
mkdirSync('../dist/photos', {recursive:true});
for (const [web, img] of Object.entries(images)) copyFileSync(img.file, '../dist/photos/'+web);
for (const portable of [false,true]) {
  const lookup = Object.fromEntries(Object.entries(images).map(([web,img]) =>
    [web.split('.')[0], {src:portable ? data(img.file) : 'photos/'+web, by:img.by, work:img.work, license:img.license}]));
  const body = base + script('const changbai='+txt('changbai.json')+';const photos='+JSON.stringify(lookup)+';\n'+txt('samples.js')) +
    script(txt('editor.js')) + '</body></html>';
  writeFileSync(portable ? '../dist/TripCanvas.html' : '../dist/index.html', body);
}
console.log('Built dist/index.html and portable dist/TripCanvas.html');
