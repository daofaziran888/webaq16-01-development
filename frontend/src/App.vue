<template>
  <div class="app-shell">
    <aside class="app-side">
      <h1 class="app-title">标准规范编发台</h1>
      <nav class="nav-list">
        <RouterLink v-for="item in navItems" :key="item.path" :to="item.path" class="nav-item">
          {{ item.label }}
        </RouterLink>
      </nav>
    </aside>
    <main class="app-main">
      <header class="app-head">
        <span class="head-desc">编订技术标准规范，记录起草轮次、表决结果和实施指导。</span>
      </header>
      <RouterView :key="$route.path" />
    </main>
  </div>
</template>

<script setup lang="ts">
const navItems = [{label:"组刊校样",path:"/proof"}, { label: "运营概览", path: "/" }, { label: "标准文件", path: "/standard" }, { label: "技术指标", path: "/tech_spec" }, { label: "检测方法", path: "/test_method" }, { label: "采用记录", path: "/adopt_log" }, { label: "修改单", path: "/amendment" }, { label: "技术委员会", path: "/committee" }, { label: "起草轮次", path: "/draft_round" }, { label: "表决结果", path: "/vote_result" }, { label: "实施指导", path: "/implementation" }, { label: "过渡方案", path: "/transition" }, { label: "培训材料", path: "/training_mat" }, { label: "符合性证明", path: "/certification" }, { label: "制修订时间线", path: "/timeline" }, { label: "经费概算", path: "/cost_estimate" }, { label: "意见收集", path: "/stkh_survey" }, { label: "试用验证", path: "/trial_run" }, { label: "发布记录", path: "/publish_note" }, { label: "废止替代", path: "/supersede_log" }]
</script>
