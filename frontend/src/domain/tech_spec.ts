import type { EntryRow } from '@/data/types'

export const MODULE = 'tech_spec'
export const ENTITY = '技术指标'
export const NAME = '技术指标'
export const OPERATION_TERM = "确认技术指标"
export const FIELDS = ["指标编号", "指标名称", "判定值", "刊号", "稿件标识", "经手编辑", "登记日期", "备注"]
export const REQUIRED_FIELDS = ["指标编号", "指标名称", "判定值"]
export const STATUS_ORDER = ["拟稿", "待审读", "已核准", "已撤回"]
export const ACTION_RULES: Record<string, string> = {"确认技术指标": "已核准", "送交审读": "待审读", "申请撤回": "已撤回"}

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
      issues.push(`技术指标 ${row.id}: 缺少刊号`)
    } else if (!validPublishNums.has(pub)) {
      issues.push(`技术指标 ${row.id}: 刊号「${pub}」未在关联模块中注册`)
    }
  }
  return issues
}

export function validateBusiness(values: Record<string, string>, allRows: EntryRow[]): string[] {
  const errors: string[] = []
  if (values['判定值'] && !/^[\d.]+[a-zA-Z]*$/.test(values['判定值'])) {
    errors.push('判定值格式无效，应为数字+可选单位')
  }
  if ((values['指标名称'] ?? '').length < 2) {
    errors.push('指标名称长度至少2字符')
  }
  const exists = allRows.some(r => r['指标编号'] === values['指标编号']?.trim() && r['刊号'] === values['刊号']?.trim())
  if (exists) {
    errors.push('指标编号与刊号组合已存在')
  }
  return errors
}
