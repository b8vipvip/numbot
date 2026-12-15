import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildPages } from '../scripts/build-pages.js'

function output(t) {
  const dir = mkdtempSync(join(tmpdir(),'numbot-pages-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  return dir
}

test('home includes public documentation fallback without scripting',t=>{
  const dir = output(t)
  buildPages(dir)
  const html = readFileSync(join(dir,'index.html'),'utf8')
  const fallback = html.match(/<noscript>(.*?)<\/noscript>/s)?.[1] || ''
  assert.match(fallback,/API 文档.*JavaScript/)
  assert.match(fallback,/href="https:\/\/github\.com\/b8vipvip\/numbot\/blob\/main\/README\.md"/)
  assert.match(fallback,/lang="en".*API documentation/)
})

test('Pages publishes only the static showcase and all assets resolve in the project directory',t=>{
  const dir = output(t)
  const base = buildPages(dir)
  assert.equal(base,'https://b8vipvip.github.io/numbot/')
  const read = f=>readFileSync(join(dir,f),'utf8')
  const names = readdirSync(dir).sort()
  assert.deepEqual(names,['.nojekyll','app.js','capabilities.webp','index.html','logo.svg','products','robots.txt','sitemap.xml','sky.webp','style.css'])
  const html = read('index.html')
  assert.match(html,/<html data-static /)
  assert.match(html,/connect-src 'none'/)
  assert.ok(html.includes('rel="canonical" href="'+base+'"'))
  assert.ok(html.includes('content="'+base+'sky.webp"'))
  assert.ok(read('sitemap.xml').includes('<loc>'+base+'</loc>'))
  assert.ok(read('robots.txt').includes('Sitemap: '+base+'sitemap.xml'))
  const js = read('app.js')
  assert.ok(js.includes("if (!document.documentElement.hasAttribute('data-static'))"))
  const code = [html,read('style.css'),js].join('\n')
  for (const [,path] of code.matchAll(/["'(]((?:\.?\/)[\w.-]+\.(?:webp|svg|css|js))["')]/g)) {
    const resolved = new URL(path,base)
    assert.ok(resolved.href.startsWith(base),path)
    assert.ok(names.includes(resolved.href.slice(base.length)),path)
  }
  assert.ok(js.includes('https://numbot.cn/v1'))
  assert.doesNotMatch(readFileSync('public/index.html','utf8'),/<html data-static /)
})

test('static build handles a different origin and rejects accidental extra output',t=>{
  const dir = output(t)
  assert.equal(buildPages(dir,'https://example.org/site'),'https://example.org/site/')
  assert.match(readFileSync(join(dir,'sitemap.xml'),'utf8'),/https:\/\/example.org\/site\//)
  assert.throws(()=>buildPages(dir,'http://example.org'),/Invalid Pages/)
  writeFileSync(join(dir,'.env'),'')
  assert.throws(()=>buildPages(dir),/Unexpected output file/)
})

test('one Pages deployment serves the catalog, homepage and working featured links under the same prefix', async t=>{
  const dir = output(t)
  const base = buildPages(dir,'https://example.org/team/site/')
  const read = f=>readFileSync(join(dir,f),'utf8')
  const products = read('products/index.html')
  assert.match(products,/<html data-static /)
  assert.match(products,/connect-src 'none'/)
  assert.ok(products.includes('rel="canonical" href="'+base+'products/"'))
  assert.ok(read('sitemap.xml').includes('<loc>'+base+'products/</loc>'))
  assert.ok(products.includes('href="../#docs"'))
  assert.ok(read('index.html').includes('href="./products/"'))
  for (const [,file] of products.matchAll(/(?:src|href)="(\.{1,2}\/[^"#]+)"/g)) {
    const url = new URL(file,base+'products/')
    assert.ok(url.href.startsWith(base),file)
    assert.ok(readFileSync(join(dir,url.href.slice(base.length).split('?')[0])).length,file)
  }
  await import('../public/products/catalog.js')
  const names = new Set(globalThis.numbotCatalog.map(item=>item.name))
  const links = [...read('index.html').matchAll(/href="\.\/products\/#product\/([^"]+)"/g)]
  assert.ok(links.length>=4)
  for (const [,name] of links) assert.ok(names.has(name),name)
  writeFileSync(join(dir,'products','assets','.env'),'')
  assert.throws(()=>buildPages(dir),/Unexpected output file/)
})

test('legacy catalog fragments move to products intact while model routes stay on the homepage', async t=>{
  const {runInNewContext} = await import('node:vm')
  const dir = output(t)
  buildPages(dir)
  const js = readFileSync(join(dir,'app.js'),'utf8')
  const code = js.slice(js.indexOf('function productRoute('), js.indexOf('function render('))
  const run = runInNewContext('('+code+')')
  assert.ok(js.includes('location.replace(legacy)'))
  for (const hash of ['#play/vision','#docs','#privacy','#capabilities','#home','#console','#terms','#pricing','']) {
    assert.equal(run(hash),null)
  }
  for (const hash of ['#products','#products?saved=1','#products?q=%E5%8D%83%E7%89%9B','#product/qnbot',
      '#compare?p=chat2api&p=qnbot','#about','#featured','#scenes','#faq']) {
    assert.equal(run(hash),'./products/'+hash)
  }
})

test('Pages requests scripts and styles by the content of each published asset',async t=>{
  const {createHash} = await import('node:crypto')
  const dir = output(t)
  buildPages(dir)
  for (const folder of ['','products']) {
    const html = readFileSync(join(dir,folder,'index.html'),'utf8')
    const assets = readdirSync(join(dir,folder)).filter(name=>/\.(js|css)$/.test(name))
    assert.ok(assets.length>=2)
    for (const asset of assets) {
      const hash = createHash('sha256').update(readFileSync(join(dir,folder,asset))).digest('hex')
      assert.ok(html.includes('"./'+asset+'?v='+hash.slice(0,12)+'"'),folder+'/'+asset)
    }
  }
})
