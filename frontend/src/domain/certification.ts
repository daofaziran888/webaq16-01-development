import type { EntryRow } from '@/data/types'

export const MODULE = 'certification'
export const ENTITY = '符合性证明'
export const NAME = '符合性证明'
export const OPERATION_TERM = "确认符合性证明"
export const FIELDS = ["证明编号", "证明机构", "依据标准", "刊号", "稿件标识", "经手编辑", "登记日期", "备注"]
export const REQUIRED_FIELDS = ["证明编号", "证明机构", "依据标准"]
export const STATUS_ORDER = ["拟稿", "待审读", "已核准", "已撤回"]
export const ACTION_RULES: Record<string, string> = {"确认符合性证明": "已核准", "送交审读": "待审读", "申请撤回": "已撤回"}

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
      issues.push(`符合性证明 ${row.id}: 缺少刊号`)
    } else if (!validPublishNums.has(pub)) {
      issues.push(`符合性证明 ${row.id}: 刊号「${pub}」未在关联模块中注册`)
    }
  }
  return issues
}

export function validateBusiness(values: Record<string, string>, allRows: EntryRow[]): string[] {
  const errors: string[] = []
  if ((values['证明机构'] ?? '').length < 3) {
    errors.push('证明机构长度至少3字符')
  }
  if (values['依据标准'] && values['依据标准'].length < 4) {
    errors.push('依据标准编号过短')
  }
  const exists = allRows.some(r => r['证明编号'] === values['证明编号']?.trim())
  if (exists) {
    errors.push('证明编号已存在')
  }
  return errors
}
