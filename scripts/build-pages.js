import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync, lstatSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { publicFiles } from '../src/assets.js'

const source = fileURLToPath(new URL('../public/', import.meta.url))
const target = fileURLToPath(new URL('../pages-dist/', import.meta.url))
const defaultURL = 'https://b8vipvip.github.io/numbot/'
const allowed = new Set([...publicFiles,'.nojekyll'])
const folders = new Set(publicFiles.map(dirname))

function validateOutput(root, prefix = '') {
  for (const entry of readdirSync(join(root,prefix),{withFileTypes:true})) {
    const path = prefix + entry.name
    if (entry.isDirectory() && folders.has(path)) validateOutput(root,path+'/')
    else if (!entry.isFile() || !allowed.has(path)) throw new Error('Unexpected output file: '+path)
  }
}

export function buildPages(directory = target, address = defaultURL) {
  const url = new URL(address)
  if (url.protocol !== 'https:' || url.search || url.hash || url.username || url.password ||
      !/^\/[a-zA-Z0-9._/-]*$/.test(url.pathname)) throw new Error('Invalid Pages base URL')
  if (!url.pathname.endsWith('/')) url.pathname += '/'
  mkdirSync(directory,{recursive:true})
  if (lstatSync(directory).isSymbolicLink()) throw new Error('Refusing symlink output')
  validateOutput(directory)
  for (const folder of folders) {
    if (!lstatSync(join(source,folder)).isDirectory()) throw new Error('Invalid public folder: '+folder)
    mkdirSync(join(directory,folder),{recursive:true})
  }
  for (const name of publicFiles) {
    const path = join(source,name)
    if (!lstatSync(path).isFile()) throw new Error('Invalid public asset: '+name)
    let data = readFileSync(path)
    if (name.endsWith('.html') || ['robots.txt','sitemap.xml'].includes(name)) {
      data = data.toString().replaceAll('https://numbot.cn/',url.href)
    }
    if (name.endsWith('.html')) {
      data = data.replace('<html ', '<html data-static ')
        .replace('<head>', `<head>\n  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'none'; base-uri 'none'; object-src 'none'; form-action 'none'">`)
      if (!data.includes('<html data-static ')) throw new Error('Missing static marker')
    }
    writeFileSync(join(directory,name),data)
  }
  // A cached root script from the previous site cannot initialize the new homepage.
  // Fingerprint only published scripts and styles, relative to each HTML entry.
  const versions = new Map()
  for (const file of publicFiles.filter(name=>/\.(js|css)$/.test(name))) {
    const hash = createHash('sha256').update(readFileSync(join(directory,file))).digest('hex')
    versions.set(join(file),hash.slice(0,12))
  }
  for (const page of publicFiles.filter(name=>name.endsWith('.html'))) {
    const html = readFileSync(join(directory,page),'utf8')
    const versioned = html.replace(/(src|href)="(\.\/[\w.-]+\.(?:js|css))"/g,(_,attr,ref)=>{
      const version = versions.get(join(dirname(page),ref))
      if (!version) throw new Error('Unpublished asset in '+page+': '+ref)
      return `${attr}="${ref}?v=${version}"`
    })
    writeFileSync(join(directory,page),versioned)
  }
  writeFileSync(join(directory,'.nojekyll'),'')
  return url.href
}

if (import.meta.main) console.log('Built static site for', buildPages(target, process.env.PAGES_BASE_URL))
