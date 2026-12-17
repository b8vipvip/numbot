import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const text = readFileSync(new URL('../public/app.js', import.meta.url),'utf8')
const start = text.indexOf('let connection = 0')
const end = text.indexOf('function disconnect()',start)
assert.ok(start >= 0 && end > start)
function fixture(initialKey = '') {
  const requests = [], deadlines = [], notices = []
  let disconnects = 0
  const current = { key:initialKey, summary:null, $:()=>({}), dashboard(){}, updateUsage(){},
    disconnect(){disconnects++},
    notify: message=>notices.push(message), t:(_zh,en)=>en,
    AbortSignal:{timeout(ms){
      const controller=new AbortController()
      deadlines.push({ms, controller})
      return controller.signal
    }},
    fetch(_url,options) {
      return new Promise((resolve,reject)=>{
        requests.push({resolve,options})
        options.signal?.addEventListener('abort',()=>reject(new DOMException('Deadline','TimeoutError')),{once:true})
      })
    }
  }
  const connect = runInNewContext(text.slice(start,end)+'\nconnect',current)
  return {requests, deadlines, notices, current, connect, get disconnects(){return disconnects}}
}

test('connection timeout surfaces a retryable error instead of leaving the console waiting',async()=>{
  const ui=fixture()
  const first=ui.connect('fixture-key')
  assert.equal(ui.deadlines.length,1)
  assert.equal(ui.deadlines[0].ms,8000)
  assert.equal(ui.requests[0].options.signal,ui.deadlines[0].controller.signal)
  ui.deadlines[0].controller.abort()
  await first
  assert.equal(ui.current.key,'')
  assert.equal(ui.disconnects,0)
  assert.match(ui.notices[0],/Retry later/)
  const retry=ui.connect('fixture-key')
  ui.requests[1].resolve({ok:true,json:async()=>({calls:3})})
  await retry
  assert.equal(ui.current.key,'fixture-key')
  assert.deepEqual(ui.current.summary,{calls:3})
})

test('a refresh timeout keeps existing usage and connection intact',async()=>{
  const ui=fixture('existing-key')
  ui.current.summary={calls:2}
  const refresh=ui.connect('existing-key')
  assert.equal(ui.deadlines.length,1)
  ui.deadlines[0].controller.abort()
  await refresh
  assert.equal(ui.current.key,'existing-key')
  assert.deepEqual(ui.current.summary,{calls:2})
  assert.equal(ui.disconnects,0)
  assert.equal(ui.notices.length,1)
})
