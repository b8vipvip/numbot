import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import test from 'node:test'
import {runInNewContext} from 'node:vm'

const app = await readFile(new URL('../public/app.js', import.meta.url), 'utf8')

// Exercise the real browser send loop with a gateway-shaped, entirely local stream.
const start = app.indexOf('const message = ({role,text,image})')
const end = app.indexOf('let connection =', start)
assert.ok(start >= 0 && end > start)
const source = app.slice(start, end)

function page(turns) {
  const text = {value:'', focus() {}}
  const notices = [], requests = []
  const context = {
    AbortController, TextDecoderStream, Blob,
    busy:false, history:[], draft:'first question', fileData:'', attachmentRead:0,
    cfg:{model:'fixture-model'}, key:'fixture-only',
    set draftText(value) { this.draft = value },
    showAttachment(){}, drawThread(){},
    t:(_zh,en)=>en, notify:value=>notices.push(value),
    $:selector=>selector==='textarea'?text:selector==='#send'?{scrollIntoView(){}}:
      selector==='#thread .answer:last-child pre'?{}:null,
    async fetch(_url, options) {
      requests.push(JSON.parse(options.body))
      const frames = turns.shift()
      const encoder = new TextEncoder()
      const stream = new ReadableStream({
        start(controller) {
          for (const frame of frames) controller.enqueue(encoder.encode('data: '+frame+'\n\n'))
          controller.close()
        }
      })
      return {ok:true, body:stream}
    }
  }
  runInNewContext('let active, summary;\n'+source+'\nthis.submit = send',context)
  return {context, requests, notices}
}
const content = text=>JSON.stringify({choices:[{delta:{content:text},finish_reason:null}]})
const role = JSON.stringify({choices:[{delta:{role:'assistant'},finish_reason:null}]})
const stop = JSON.stringify({choices:[{delta:{},finish_reason:'stop'}]})
const usage = JSON.stringify({choices:[],usage:{prompt_tokens:2,completion_tokens:1,total_tokens:3}})

for (const chunks of [[],[content(' \t\n')]]) {
  test('a completed stream with '+(chunks.length?'only whitespace':'no answer text')+' restores the draft and leaves no invalid history',async()=>{
    const {context,requests,notices}=page([[role,...chunks,stop,usage,'[DONE]'],[role,content('Useful answer'),stop,usage,'[DONE]']])
    await context.submit({preventDefault(){}})
    assert.equal(context.draft,'first question')
    assert.equal(context.history.length,0)
    assert.match(notices[0],/Reply incomplete/)
    await context.submit({preventDefault(){}})
    assert.deepEqual(requests[1].messages,[{role:'user',content:'first question'}])
    assert.equal(context.history[1].text,'Useful answer')
  })
}

test('a real reply keeps streaming whitespace and is included on the next turn',async()=>{
  const {context,requests,notices}=page([[role,content('Line one'),content('\n  '),content('line two'),stop,usage,'[DONE]'],[content('Next answer'),stop,usage,'[DONE]']])
  await context.submit({preventDefault(){}})
  assert.equal(context.history[1].text,'Line one\n  line two')
  context.draftText='follow-up'
  await context.submit({preventDefault(){}})
  assert.equal(requests[1].messages[1].content,'Line one\n  line two')
  assert.deepEqual(notices,[])
})

test('a stream closing without DONE still keeps the draft',async()=>{
  const {context}=page([[role,content('partial'),stop,usage]])
  await context.submit({preventDefault(){}})
  assert.equal(context.draft,'first question')
  assert.equal(context.history.length,0)
})
