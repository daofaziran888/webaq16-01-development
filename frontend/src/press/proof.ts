import { MODULES } from '@/data/modules'
import { listRows } from '@/data/local-store'

export type Proof = {key:string, label:string, issue:string, editor:string, version:number, copy:string}
export function manuscripts() {
  return MODULES.flatMap(m => listRows(m.key).map(row => ({
    key: `${m.key}/${row.id}`, label: `${m.name} · ${row[m.fields[0]]}`,
    issue: String(row['刊号'] || '增刊'), editor: String(row['经手编辑'] || '编辑部')
  })))
}
export function saveProof(key:string, copy:string, history:Proof[]) {
  const source = manuscripts().find(row=>row.key===key)
  if (!source) throw Error('原稿不存在')
  const version = history.filter(item=>item.key===key).length + 1
  const next = [...history,{...source,version,copy}]
  localStorage.setItem('press:proofs',JSON.stringify(next))
  return next
}
// 从排版稿提取当前版式支持的正文。所有排版属性留在原稿。
const layouts = new Set('p strong em br ol ul li h2 h3 blockquote code sup sub table tbody tr td th del ins small mark aside'.split(' '))
export function compose(copy:string) {
  const page = document.createElement('template')
  page.innerHTML = copy
  function transfer(node:Node):Node {
    if (node.nodeType===Node.TEXT_NODE) return document.createTextNode(node.textContent || '')
    const tag = node.nodeName.toLowerCase()
    const out = layouts.has(tag) ? document.createElement(tag) : document.createDocumentFragment()
    for (const child of Array.from(node.childNodes)) out.appendChild(transfer(child))
    return out
  }
  const body=document.createElement('article')
  body.appendChild(transfer(page.content))
  return body
}
