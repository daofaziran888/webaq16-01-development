import {compose, type Proof} from './proof'
export function bindIssue(items:Proof[], selected:Proof) {
  const next = items.filter(item=>item.key!==selected.key).concat(selected)
  localStorage.setItem('press:issue',JSON.stringify(next))
  return next
}
export function renderIssue(item:Proof) {
  const body=compose(item.copy)
  return body.innerHTML
}
export function makeReceipt(items:Proof[]) {
  return items.map(item=>{
    const body=compose(item.copy)
    const title=body.querySelector('h2')?.textContent || item.label
    const contents = Array.from(body.querySelectorAll('li, tr, p')).map(node=>node.textContent?.trim()).filter(Boolean)
    return {key:item.key, version:item.version, title, label:item.label, contents, editor:item.editor}
  })
}
export function printCopy(items:Proof[]) {
  const volume=document.createElement('main')
  for (const item of items) {
    const header=document.createElement('h1')
    header.textContent=item.label+' 第'+item.version+'版'
    volume.append(header,compose(item.copy))
  }
  return '<!DOCTYPE html><meta charset="utf-8"><title>标准汇编</title>'+volume.outerHTML
}
export function download(name:string,text:string) {
  const a=document.createElement('a'); a.download=name
  a.href=URL.createObjectURL(new Blob([text],{type:'application/octet-stream'}))
  a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
export function readPackage(raw:string):Proof[] {
  const pack=JSON.parse(raw)
  if (pack.format!==1 || !Array.isArray(pack.items) || !pack.items.every((item:Proof)=>item && Number.isInteger(item.version) && ['copy','key','label','editor','issue'].every(field=>typeof item[field as keyof Proof]==='string'))) throw Error('无法识别校样包')
  return pack.items
}
