<template>
<section class="page proof">
<h2>组刊校样</h2>
<label>登记稿件 <select id="source" v-model="key" @change="openLatest"><option v-for="s in sources" :key="s.key" :value="s.key">{{s.label}}</option></select></label>
<p>可粘贴含排版标记的条文，保存后选择版次编入本期。</p>
<textarea id="copy" v-model="copy" rows="6" aria-label="校样原稿"/>
<button class="btn primary" @click="save">保存校样</button>
<button v-for="item in versions" :key="item.version" class="btn" @click="open(item)">第{{item.version}}版</button>
<article id="preview" v-html="compose(copy).innerHTML"/>
<button class="btn" :disabled="!selected" @click="include">编入本期</button>
<h3>本期汇编</h3>
<input id="filter" aria-label="检索本期" v-model="query" placeholder="检索正文或稿件名称"/>
<div id="issue"><section v-for="item in visible" :key="item.key"><header>{{item.label}} · 第{{item.version}}版 · {{item.editor}}</header>
<article v-html="renderIssue(item)"/><button class="btn" @click="open(item)">调阅</button><button class="btn" @click="withdraw(item)">撤出</button></section></div>
<button class="btn" @click="receipt=makeReceipt(visible)">生成交接单</button>
<button class="btn" @click="download('汇编.html',printCopy(visible))">下载印样</button>
<button class="btn" @click="download('校样包.json',JSON.stringify({format:1,items:visible}))">导出校样包</button>
<label>接收校样包 <input type="file" accept=".json" @change="receive"/></label>
<p role="status">{{notice}}</p>
<div id="receipt"><div v-for="line in receipt" :key="line.key">{{line.label}} · 第{{line.version}}版 · {{line.title}}<ol><li v-for="(text,i) in line.contents" :key="i">{{text}}</li></ol></div></div>
</section></template>
<script setup lang="ts">
import { computed, ref } from 'vue'
import { compose,manuscripts,saveProof,type Proof } from '@/press/proof'
import { bindIssue,download,makeReceipt,printCopy,readPackage,renderIssue } from '@/press/issue'
const sources=manuscripts(),key=ref(sources[0]?.key||''),copy=ref(''),query=ref(''),notice=ref('')
const history=ref<Proof[]>(JSON.parse(localStorage.getItem('press:proofs')||'[]'))
const items=ref<Proof[]>(JSON.parse(localStorage.getItem('press:issue')||'[]'))
const receipt=ref<ReturnType<typeof makeReceipt>>([]), selected=ref<Proof>()
const versions=computed(()=>history.value.filter(item=>item.key===key.value))
const visible=computed(()=>items.value.filter(item=>(item.label+compose(item.copy).textContent).includes(query.value)))
function open(item:Proof){key.value=item.key;copy.value=item.copy;selected.value=item}
function openLatest(){const list=versions.value; selected.value=list[list.length-1]; copy.value=selected.value?.copy||''}
function save(){history.value=saveProof(key.value,copy.value,history.value); openLatest();notice.value='已保存第'+selected.value?.version+'版'}
function include(){if(selected.value)items.value=bindIssue(items.value,selected.value)}
function withdraw(row:Proof){items.value=items.value.filter(item=>item.key!==row.key);localStorage.setItem('press:issue',JSON.stringify(items.value))}
async function receive(event:Event){
  const file=(event.target as HTMLInputElement).files?.[0]; if(!file)return
  try {const rows=readPackage(await file.text());for(const row of rows) items.value=bindIssue(items.value,row);notice.value=`已接收${rows.length}份校样`}
  catch{notice.value='接收失败，请检查校样包'}
}
openLatest()
</script>
<style scoped>
.proof{display:block}.proof textarea,.proof article,.proof section,.proof input,.proof select{padding:10px;border:1px solid #b8c7d4;border-radius:5px;margin:10px 0}.proof textarea{display:block;width:100%}.proof button{margin:4px}.proof article{background:white;min-height:44px}.proof :deep(td),.proof :deep(th){border:1px solid #899;padding:5px}
</style>
