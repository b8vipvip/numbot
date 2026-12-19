import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const source = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8')
const functions = source.slice(source.indexOf('async function send(e)'), source.indexOf('function disconnect()'))
const setup = "let key='synthetic', summary={calls:3}, active, busy=false, draft='test', fileData='', history=[]; const cfg={model:'test'};\nconst t=(x)=>x, notify=()=>{}, showAttachment=()=>{}, drawThread=()=>{}, dashboard=()=>{}, message=(x)=>x;\nconst elem={value:'test',textContent:'',focus(){},scrollIntoView(){}}; const $=(x)=>elem; class AbortController{signal={};abort(){}} class Blob{size=100} class TextDecoderStream{};\nlet resolveUsage, resolveChat; const fetch=(url)=>new Promise(r=>{if(url==='/api/usage')resolveUsage=r;else resolveChat=r;}); "
const scenario = "\nreturn (async()=>{const s=send({preventDefault(){}});const u=connect(key);const events=['data: {\"choices\":[{\"delta\":{\"content\":\"hello\"}}]}\\n\\n','data: [DONE]\\n\\n'];resolveChat({ok:true,body:{pipeThrough(){return this},getReader(){return {async read(){return {value:events.shift(),done:false}}}}}});await s;const afterReply=summary?.calls??null; resolveUsage({ok:true,async json(){return {calls:3}}});await Promise.resolve();await Promise.resolve();const afterLateUsage=summary?.calls??null;resolveUsage({ok:true,async json(){return {calls:4}}});await u;return {afterReply,afterLateUsage,afterFreshUsage:summary?.calls??null,answer:history[1]?.text};})();"

test('an in-flight usage refresh cannot restore counts from before a completed reply', async () => {
  assert.ok(functions.includes('async function connect(token)'))
  const result = await new Function(setup + functions + scenario)()
  assert.deepEqual(result, { afterReply: null, afterLateUsage: null, afterFreshUsage: 4, answer: 'hello' })
})
