import { MODULE_BY_KEY } from '@/data/modules'
import { allRows, listRows, resetRows, saveRows } from '@/data/local-store'
import type { ActionResult, EntryRow, ModuleMeta, OverviewResult, PageResult } from '@/data/types'
import { domainFor } from '@/domain'

// 会写进数据的「往回走」动作：命中就把这条记录标成异常态，看板上能一眼看出来。
const NEGATIVE_ACTIONS = ['撤回', '撤销', '作废', '拒绝', '驳回', '停用', '忽略', '下线', '回滚']

export function moduleMeta(key: string): ModuleMeta {
  const meta = MODULE_BY_KEY.get(key)
  if (!meta) {
    throw new Error(`没有登记名为 ${key} 的业务模块`)
  }
  return meta
}

export function filterRows(rows: EntryRow[], filters: Record<string, string>): EntryRow[] {
  const pairs = Object.entries(filters).filter(([, value]) => value.trim() !== '')
  if (pairs.length === 0) {
    return rows
  }
  return rows.filter((row) =>
    pairs.every(([field, value]) => String(row[field] ?? '').includes(value.trim())),
  )
}

export function listEntries(key: string, filters: Record<string, string> = {}): PageResult {
  const matched = filterRows(listRows(key), filters)
  return { items: matched, total: matched.length, page: 1, size: matched.length }
}

export function createEntry(key: string, values: Record<string, string>): ActionResult {
  const meta = moduleMeta(key)
  const missing = domainFor(key).validate(values)
  if (missing.length) {
    return { ok: false, message: `缺少必填字段：${missing.join('、')}` }
  }
  const rows = listRows(key)
  const id = Math.max(0, ...rows.map((row) => Number(row.id) || 0)) + 1
  const entry: EntryRow = {
    id,
    ...Object.fromEntries(meta.fields.map((field) => [field, values[field]?.trim() ?? ''])),
    status: meta.statuses[0],
    pending: true,
    abnormal: false,
  }
  saveRows(key, [...rows, entry])
  return { ok: true, message: `${meta.entity}已登记` }
}

export function runAction(key: string, id: number, action: string): ActionResult {
  const meta = moduleMeta(key)
  const target = domainFor(key).actionTarget(action)
  if (!target) {
    return { ok: false, message: `${meta.entity}没有登记「${action}」这个动作` }
  }
  const rows = listRows(key)
  const index = rows.findIndex((row) => Number(row.id) === id)
  if (index < 0) {
    return { ok: false, message: `没有找到编号为 ${id} 的${meta.entity}` }
  }
  const hold = meta.hold
  if (hold && action === hold.action) {
    const link = rows[index][hold.match_field]
    if (!link || listRows(hold.source).some(row => String(row[hold.match_field] ?? "") === link && row.status === hold.source_status)) {
      return { ok: false, message: hold.message }
    }
  }
  const lastStatus = meta.statuses[meta.statuses.length - 1]
  const updated: EntryRow = {
    ...rows[index],
    status: target,
    pending: target !== lastStatus && target !== '已确认',
    abnormal: NEGATIVE_ACTIONS.some((verb) => action.startsWith(verb)),
  }
  const next = [...rows]
  next[index] = updated
  saveRows(key, next)
  return { ok: true, message: `${meta.entity}已${action}，当前状态「${target}」` }
}

export function resetModule(key: string): PageResult {
  resetRows(key)
  return listEntries(key)
}

function csvCell(value: unknown): string {
  let text = value === null || value === undefined ? '' : String(value)
  if (/^[=+@-]/.test(text)) text = `'${text}`
  return `"${text.replace(/"/g, '""')}"`
}

export function exportEntries(
  key: string,
  filters: Record<string, string> = {},
): { filename: string; content: string } {
  const meta = moduleMeta(key)
  const header = ['id', ...meta.fields, 'status']
  const lines = [header.map(csvCell).join(',')]
  for (const row of filterRows(listRows(key), filters)) {
    lines.push([row.id, ...meta.fields.map((field) => row[field] ?? ''), row.status].map(csvCell).join(','))
  }
  return { filename: `${meta.key}.csv`, content: `\uFEFF${lines.join('\n')}` }
}

export function downloadEntries(key: string, filters: Record<string, string> = {}): void {
  const { filename, content } = exportEntries(key, filters)
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  URL.revokeObjectURL(url)
}

/* ---------- 跨模块查询 ---------- */

export function listEntriesByParent(parentKey: string, parentField: string, childKey: string, childField: string): PageResult {
  const parentRows = listRows(parentKey)
  const parentValues = new Set(parentRows.map(r => r[parentField]))
  const childRows = listRows(childKey).filter(r => parentValues.has(r[childField]))
  return { items: childRows, total: childRows.length, page: 1, size: childRows.length }
}

export function aggregateByPubNum(): Record<string, { policyCount: number; clauseCount: number; moduleKeys: string[] }> {
  const result: Record<string, { policyCount: number; clauseCount: number; moduleKeys: string[] }> = {}
  const all = allRows()
  for (const key of Object.keys(all)) {
    for (const row of (all[key] ?? [])) {
      const pubNum = row['刊号'] as string
      if (!pubNum) continue
      if (!result[pubNum]) result[pubNum] = { policyCount: 0, clauseCount: 0, moduleKeys: [] }
      if (key === 'policy') result[pubNum].policyCount++
      else if (key === 'clause') result[pubNum].clauseCount++
      if (!result[pubNum].moduleKeys.includes(key)) result[pubNum].moduleKeys.push(key)
    }
  }
  return result
}

export function checkCrossModuleHold(key: string): { ok: boolean; dependents: string[]; message: string } {
  const meta = moduleMeta(key)
  const rows = listRows(key)
  const dependents: string[] = []
  const all = allRows()
  for (const [modKey, m] of MODULE_BY_KEY) {
    const h = m.hold
    if (h && h.source === key) {
      const doneCount = (all[modKey] ?? []).filter(r => r.status === '已核准').length
      dependents.push(`${m.name}(${doneCount})`)
    }
  }
  return {
    ok: dependents.length === 0,
    dependents,
    message: dependents.length ? `以下模块依赖${meta.name}：${dependents.join('、')}` : '无下游依赖'
  }
}

/* ---------- 安全过滤 ---------- */

const INJECTION_PATTERNS: { name: string; pattern: RegExp; severity: 'critical' | 'high' | 'medium' | 'low' }[] = [
  { name: 'script标签注入', pattern: /<script\b/i, severity: 'critical' },
  { name: 'on事件处理器', pattern: /\bon\w+\s*=/i, severity: 'critical' },
  { name: 'javascript协议', pattern: /javascript\s*:/i, severity: 'critical' },
  { name: 'HTML标签注入', pattern: /<\s*(iframe|object|embed|link|meta)\b/i, severity: 'high' },
  { name: 'CSS表达式注入', pattern: /expression\s*\(/i, severity: 'high' },
  { name: 'eval调用', pattern: /\beval\s*\(/i, severity: 'medium' },
]

export function validateStorageFormat(key: string): { ok: boolean; issues: string[]; rawValue: string | null } {
  try {
    const raw = localStorage.getItem(key)
    if (raw === null) return { ok: true, issues: [], rawValue: null }
    try { JSON.parse(raw) } catch {
      return { ok: false, issues: ['JSON格式损坏'], rawValue: raw.substring(0, 100) }
    }
    const issues: string[] = []
    for (const injection of INJECTION_PATTERNS) {
      if (injection.pattern.test(raw)) {
        issues.push(`检测到${injection.name}（严重度: ${injection.severity}）`)
      }
    }
    return { ok: issues.length === 0, issues, rawValue: raw.substring(0, 200) }
  } catch {
    return { ok: false, issues: ['读取localStorage键异常'], rawValue: null }
  }
}

const KNOWN_KEY_PREFIXES = ['cc20066_', 'cc_', 's11_']
const MAX_KEY_SIZE_BYTES = 100 * 1024

export function auditAccessMap(): {
  totalKeys: number
  safeKeys: number
  riskyKeys: number
  unknownPrefixKeys: string[]
  largeKeys: { key: string; sizeBytes: number }[]
  byPrefix: Record<string, number>
} {
  const totalKeys = localStorage.length
  const unknownPrefixKeys: string[] = []
  const largeKeys: { key: string; sizeBytes: number }[] = []
  const byPrefix: Record<string, number> = {}
  let safeKeys = 0
  let riskyKeys = 0

  for (let i = 0; i < totalKeys; i++) {
    const key = localStorage.key(i)
    if (!key) continue
    const value = localStorage.getItem(key) ?? ''
    const sizeBytes = new Blob([value]).size
    const known = KNOWN_KEY_PREFIXES.some(p => key.startsWith(p))
    if (!known) { unknownPrefixKeys.push(key); riskyKeys++ }
    else { safeKeys++ }
    if (sizeBytes > MAX_KEY_SIZE_BYTES) largeKeys.push({ key, sizeBytes })
    const prefix = known ? KNOWN_KEY_PREFIXES.find(p => key.startsWith(p)) || 'other' : 'unknown'
    byPrefix[prefix] = (byPrefix[prefix] ?? 0) + 1
  }

  return { totalKeys, safeKeys, riskyKeys, unknownPrefixKeys, largeKeys, byPrefix }
}

export function exportCrossModule(outputFormat: 'csv' | 'json' = 'csv'): { filename: string; content: string } {
  const all = allRows()
  const lines: string[] = []
  if (outputFormat === 'csv') {
    lines.push('模块,刊号,状态,文件编号,登记日期')
    for (const [key, rows] of Object.entries(all)) {
      for (const row of rows) {
        lines.push(`${key},${row['刊号'] ?? ''},${row.status},${row['文件编号'] ?? row['条款编号'] ?? row['版本编号'] ?? ''},${row['登记日期'] ?? ''}`)
      }
    }
    return { filename: 'cross_module_export.csv', content: '\uFEFF' + lines.join('\n') }
  }
  const output: Record<string, Record<string, string>[]> = {}
  for (const [key, rows] of Object.entries(all)) {
    output[key] = rows.map(r => {
      const item: Record<string, string> = {}
      for (const k of Object.keys(r)) if (typeof r[k] === 'string') item[k] = r[k] as string
      return item
    })
  }
  return { filename: 'cross_module_export.json', content: JSON.stringify(output, null, 2) }
}

export function loadOverview(): OverviewResult {
  const rows = allRows()
  const modules = [...MODULE_BY_KEY.values()].map((meta) => {
    const entries = rows[meta.key] ?? []
    return {
      name: meta.name,
      created: entries.length,
      pending: entries.filter((row) => row.pending).length,
      abnormal: entries.filter((row) => row.abnormal).length,
    }
  })
  const cards = [
    { label: '业务模块', value: modules.length },
    { label: '登记总量', value: modules.reduce((sum, item) => sum + item.created, 0) },
    { label: '待处理', value: modules.reduce((sum, item) => sum + item.pending, 0) },
    { label: '异常量', value: modules.reduce((sum, item) => sum + item.abnormal, 0) },
  ]
  return { cards, modules }
}
