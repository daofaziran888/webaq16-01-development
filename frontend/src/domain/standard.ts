import type { EntryRow } from '@/data/types'

export const MODULE = 'standard'
export const ENTITY = '标准文件'
export const NAME = '标准文件'
export const OPERATION_TERM = "确认标准文件"
export const FIELDS = ["标准编号", "标准名称", "归口单位", "刊号", "稿件标识", "经手编辑", "登记日期", "备注"]
export const REQUIRED_FIELDS = ["标准编号", "标准名称", "归口单位"]
export const STATUS_ORDER = ["拟稿", "待审读", "已核准", "已撤回"]
export const ACTION_RULES: Record<string, string> = {"确认标准文件": "已核准", "送交审读": "待审读", "申请撤回": "已撤回"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function crossReference(rows: EntryRow[], otherModuleRows: EntryRow[]): string[] {
  const issues: string[] = []
  const validPublishNums = new Set(otherModuleRows.map(row => row['刊号']).filter(Boolean))
  for (const row of rows) {
    const pub = row['刊号']
    if (!pub) {
      issues.push(`标准文件 ${row.id}: 缺少刊号`)
    } else if (!validPublishNums.has(pub)) {
      issues.push(`标准文件 ${row.id}: 刊号「${pub}」未在关联模块中注册`)
    }
  }
  return issues
}

export function validateBusiness(values: Record<string, string>, allRows: EntryRow[]): string[] {
  const errors: string[] = []
  if (/^\d+$/.test(values['标准编号'] ?? '')) {
    errors.push('标准编号不能为纯数字')
  }
  if ((values['归口单位'] ?? '').length < 2) {
    errors.push('归口单位长度至少2字符')
  }
  const exists = allRows.some(r => r['标准编号'] === values['标准编号']?.trim() && r['标准名称'] === values['标准名称']?.trim())
  if (exists) {
    errors.push('标准编号与标准名称组合已存在')
  }
  if (values['刊号'] && !/^[A-Z]{2}\d{4}$/.test(values['刊号'])) {
    errors.push('刊号格式应为两位大写字母+四位数字')
  }
  return errors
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
