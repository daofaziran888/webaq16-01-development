# 标准规范编发台

编订技术标准规范，记录起草轮次、表决结果和实施指导。

界面使用 Vue 3 + Vite + TypeScript。业务数据由
`frontend/src/data/` 下的本地数据层提供：首次打开用示例数据播种，之后的登记、筛选与状态流转
结果都持久化在浏览器 `localStorage` 里，刷新或重开浏览器都还在。dev server 已关掉自动打开页面，
启动后按终端打印的地址手工打开。

## 目录结构

```text
.
├── frontend/                 Vue 3 + Vite + TypeScript 前端（唯一运行单元）
│   ├── src/views/WorkbenchView.vue|tsx  全部模块共享工作台
│   ├── src/domain/           每个模块独立数据计算与状态逻辑
│   ├── src/api/local-service.ts   本地数据服务：列表、筛选、动作流转、导出
│   ├── src/data/             模块元数据 / 示例数据 / localStorage 持久化
│   └── vite.config.ts        dev server 配置（open: false，无 /api 代理）
├── .gitignore
└── docker-compose.yml
```

## 启动

```bash
cd frontend
npm ci
npm run dev
```

前端默认监听 `http://127.0.0.1:5173/`，dev server 不会自动打开浏览器，需要自己访问。

生产构建：

```bash
cd frontend
npm run build
```

## 业务模块

| 模块 | 目录 | 业务对象 | 主要字段 |
| --- | --- | --- | --- |
| 标准文件 | `standard` | 标准文件 | 标准编号、标准名称、归口单位 |
| 技术指标 | `tech_spec` | 技术指标 | 指标编号、指标名称、判定值 |
| 检测方法 | `test_method` | 检测方法 | 方法编号、方法名称、引用标准 |
| 采用记录 | `adopt_log` | 采用记录 | 采用编号、原标准号、采用程度 |
| 修改单 | `amendment` | 修改单 | 修改单号、修改条款、修改原因 |
| 技术委员会 | `committee` | 技术委员会 | 委员会编号、委员会名称、秘书处单位 |
| 起草轮次 | `draft_round` | 起草轮次 | 轮次编号、起草人、征求意见期 |
| 表决结果 | `vote_result` | 表决结果 | 表决编号、赞成数、反对数 |
| 实施指导 | `implementation` | 实施指导 | 指导编号、实施要点、适用对象 |
| 过渡方案 | `transition` | 过渡方案 | 方案编号、旧标准号、过渡期限 |
| 培训材料 | `training_mat` | 培训材料 | 材料编号、材料类型、目标读者 |
| 符合性证明 | `certification` | 符合性证明 | 证明编号、证明机构、依据标准 |
| 制修订时间线 | `timeline` | 制修订时间线 | 阶段名称、起止日期、责任单位 |
| 经费概算 | `cost_estimate` | 经费概算 | 概算编号、经费科目、预算金额 |
| 意见收集 | `stkh_survey` | 意见收集 | 收集编号、反馈来源、建议摘要 |
| 试用验证 | `trial_run` | 试用验证 | 验证编号、试用单位、验证结论 |
| 发布记录 | `publish_note` | 发布记录 | 记录编号、发布机关、发布日期 |
| 废止替代 | `supersede_log` | 废止替代 | 废止编号、废止标准号、替代标准号 |

## 约定

- 所有模块共享 `frontend/src/views/WorkbenchView.vue|tsx`，读写统一走
  `frontend/src/api/local-service.ts`。
- 字段、状态、动作与流转目标集中在 `frontend/src/data/modules.ts`；示例数据在
  `frontend/src/data/seed.ts`。
- 状态流转由 `local-service.ts` 统一落盘，模块级字段校验和动作规则在
  `frontend/src/domain/<模块>.ts`，共享页面不写业务判断。
- 想回到初始数据：清掉浏览器里 `standardpub-desk:entries` 这一项，或调用 `resetModule(模块)`。

## 组刊校样
从登记稿件选择原稿，在组刊校样中保存带基础排版的条文。每次保存产生一个版次。编入本期后可按正文检索，生成交接单、下载离线印样，或导出格式 1 的校样包，供另一浏览器接收。当前版式保留常用段落、强调、表格和列表，去掉来源属性。交接单按段落、列表项、表格行提取内容。
