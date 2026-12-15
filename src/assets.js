// Shared allowlist for the live gateway and the read-only Pages build.
export const publicFiles = [
  'index.html', 'app.js', 'style.css', 'sky.webp', 'logo.svg', 'capabilities.webp',
  'robots.txt', 'sitemap.xml',
  'products/index.html', 'products/app.js', 'products/catalog.js', 'products/directory.js',
  'products/style.css', 'products/assets/expedition.webp', 'products/assets/studio.webp',
  'products/assets/mark.svg'
]
const mime = {
  html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css',
  svg: 'image/svg+xml', webp: 'image/webp', txt: 'text/plain', xml: 'application/xml'
}
export const assets = new Map(publicFiles.map(file => ['/' + file, mime[file.split('.').at(-1)]]))
