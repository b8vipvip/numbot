import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildPages } from '../scripts/build-pages.js'

test('published homepage keeps its gradient title legible in forced colors', t=>{
  const dir = mkdtempSync(join(tmpdir(),'numbot-colors-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  buildPages(dir)
  const css = readFileSync(join(dir,'style.css'),'utf8')
  assert.match(css,/\.hero h1 span\s*\{[^}]*linear-gradient\([^}]*-webkit-text-fill-color:\s*transparent/)
  assert.match(css,/@media\s*\(forced-colors:\s*active\)\s*\{\s*\.hero h1 span\s*\{[^}]*-webkit-text-fill-color:\s*CanvasText/)
})
