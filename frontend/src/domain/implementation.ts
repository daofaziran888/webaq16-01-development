import type { EntryRow } from '@/data/types'

export const MODULE = 'implementation'
export const ENTITY = '实施指导'
export const NAME = '实施指导'
export const OPERATION_TERM = "确认实施指导"
export const FIELDS = ["指导编号", "实施要点", "适用对象", "刊号", "稿件标识", "经手编辑", "登记日期", "备注"]
export const REQUIRED_FIELDS = ["指导编号", "实施要点", "适用对象"]
export const STATUS_ORDER = ["拟稿", "待审读", "已核准", "已撤回"]
export const ACTION_RULES: Record<string, string> = {"确认实施指导": "已核准", "送交审读": "待审读", "申请撤回": "已撤回"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function domainSnapshot(rows: EntryRow[]) {
  return {
    module: MODULE,
    entity: ENTITY,
    artifact: `${ENTITY}状态记录`,
    count: rows.length,
    abnormal: rows.filter((row) => row.abnormal).length,
    byStatus: Object.fromEntries(
      STATUS_ORDER.map((status) => [status, rows.filter((row) => row.status === status).length]),
    ),
  }
}

export function crossReference(rows: EntryRow[], otherModuleRows: EntryRow[]): string[] {
  const issues: string[] = []
  const validPublishNums = new Set(otherModuleRows.map(row => row['刊号']).filter(Boolean))
  for (const row of rows) {
    const pub = row['刊号']
    if (!pub) {
      issues.push(`实施指导 ${row.id}: 缺少刊号`)
    } else if (!validPublishNums.has(pub)) {
      issues.push(`实施指导 ${row.id}: 刊号「${pub}」未在关联模块中注册`)
    }
  }
  return issues
}

export function validateBusiness(values: Record<string, string>, allRows: EntryRow[]): string[] {
  const errors: string[] = []
  if ((values['实施要点'] ?? '').length < 5) {
    errors.push('实施要点长度至少5字符')
  }
  if (values['适用对象'] && values['适用对象'].length < 2) {
    errors.push('适用对象长度至少2字符')
  }
  const exists = allRows.some(r => r['指导编号'] === values['指导编号']?.trim())
  if (exists) {
    errors.push('指导编号已存在')
  }
  return errors
}
