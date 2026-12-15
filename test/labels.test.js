import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { runInNewContext } from 'node:vm'

const app = readFileSync(new URL('../public/app.js',import.meta.url),'utf8')
const html = readFileSync(new URL('../public/index.html',import.meta.url),'utf8')

test('home labels match its selected language without changing disclosure state',()=>{
  const elements = [['nav','主导航','Main'],['menu','导航菜单','Menu']].map(([id,zh,en])=>{
    const tag = html.match(new RegExp('<[^>]+id="'+id+'"[^>]*>'))?.[0] || ''
    assert.ok(tag.includes('aria-label="'+zh+'"'))
    assert.ok(tag.includes('data-en-label="'+en+'"'))
    const attributes = new Map([['aria-label',zh],['aria-expanded','true'],['aria-controls','nav']])
    return {attributes, dataset:{enLabel:en}, getAttribute:key=>attributes.get(key),
      setAttribute:(key,value)=>attributes.set(key,value)}
  })
  const setup = app.split('\n').find(line=>line.startsWith('const translatedLabels = '))
  const update = app.split('\n').find(line=>line.includes('translatedLabels.forEach'))
  assert.ok(setup && update)
  let language = 0
  const render = runInNewContext(setup+';\n(()=>{'+update+'})', {
    all:selector=>{assert.equal(selector,'[data-en-label]');return elements},
    t:(zh,en)=>language ? en : zh
  })
  for (language of [0,1,0]) {
    render()
    assert.deepEqual(elements.map(el=>el.getAttribute('aria-label')),language ? ['Main','Menu'] : ['主导航','导航菜单'])
    assert.equal(elements[1].getAttribute('aria-expanded'),'true')
    assert.equal(elements[1].getAttribute('aria-controls'),'nav')
  }
})
