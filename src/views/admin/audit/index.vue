<script setup lang="ts">
/**
 * 审计日志 —— 只读,记录全部敏感操作
 */
import { reactive, ref } from "vue";
import { getAuditLogs } from "@/api/audit";
import type { AuditLog } from "@/types/admin";
import type { BusinessSearchItem } from "@/types/business";

defineOptions({ name: "AdminAudit" });

const dataList = ref<AuditLog[]>([]);
const loading = ref(false);
const total = ref(0);
const page = ref(1);
const pageSize = ref(10);

const searchItems: BusinessSearchItem[] = [
  {
    prop: "operatorName",
    label: "操作人",
    type: "input",
    placeholder: "请输入操作人"
  },
  {
    prop: "operationType",
    label: "操作类型",
    type: "select",
    placeholder: "请选择操作类型",
    options: [
      { label: "创建客户账号", value: "创建客户账号" },
      { label: "调整客户积分", value: "调整客户积分" },
      { label: "修改客户价格", value: "修改客户价格" },
      { label: "修改佣金规则", value: "修改佣金规则" },
      { label: "修改私有比例", value: "修改私有比例" },
      { label: "确认结算", value: "确认结算" },
      { label: "启用客户", value: "启用客户" },
      { label: "禁用客户", value: "禁用客户" },
      { label: "删除分销商", value: "删除分销商" },
      { label: "设置默认模型", value: "设置默认模型" },
      { label: "一键统一客户价格", value: "一键统一客户价格" },
      { label: "一键统一佣金价格", value: "一键统一佣金价格" },
      { label: "人工标记任务", value: "人工标记任务" }
    ]
  },
  { prop: "createdAtRange", label: "时间范围", type: "date-range" }
];

const searchModel = reactive<Record<string, any>>({});

const columns: TableColumnList = [
  { label: "ID", prop: "id", width: 90 },
  { label: "操作人", prop: "operatorName", minWidth: 100 },
  { label: "角色", prop: "role", width: 110, slot: "role" },
  { label: "操作类型", prop: "operationType", minWidth: 130 },
  { label: "操作对象", prop: "target", minWidth: 140, slot: "target" },
  { label: "详情", prop: "detail", minWidth: 260, showOverflowTooltip: true },
  { label: "IP", prop: "ipAddress", width: 130 },
  { label: "时间", prop: "createdAt", minWidth: 150 }
];

const ROLE_TAG: Record<string, "success" | "warning" | "danger" | "info"> = {
  SUPER_ADMIN: "danger",
  STAFF_ADMIN: "warning",
  DISTRIBUTOR: "info"
};

async function fetchData() {
  loading.value = true;
  try {
    const range = searchModel.createdAtRange;
    // date-range 结束值恒为当日 00:00:00,归一到 23:59:59 使结束日当天数据包含进来
    const createdAtRange: [string, string] | null =
      range?.length === 2
        ? [
            range[0] ?? "",
            range[1] ? range[1].replace(/\s00:00:00$/, " 23:59:59") : ""
          ]
        : null;
    const res = await getAuditLogs({
      page: page.value,
      pageSize: pageSize.value,
      operatorName: searchModel.operatorName,
      operationType: searchModel.operationType,
      createdAtRange
    });
    dataList.value = res.data.list;
    total.value = res.data.total;
  } finally {
    loading.value = false;
  }
}

/** BusinessSearch @search 提交其内部表单对象拷贝(form),须回填到本页 searchModel,筛选才会生效 */
function onSearch(form?: Record<string, any>) {
  Object.keys(searchModel).forEach(k => delete searchModel[k]);
  Object.assign(searchModel, form || {});
  page.value = 1;
  fetchData();
}

/** 重置:清空本页搜索条件(BusinessSearch 已自行重置表单 UI),刷新回第一页 */
function onReset() {
  Object.keys(searchModel).forEach(k => delete searchModel[k]);
  page.value = 1;
  fetchData();
}

function onPageChange() {
  fetchData();
}

fetchData();
</script>

<template>
  <div>
    <BusinessSearch
      :search-items="searchItems"
      @search="onSearch"
      @reset="onReset"
    />

    <el-card shadow="never">
      <BusinessTable
        v-model:page="page"
        v-model:page-size="pageSize"
        :data="dataList"
        :columns="columns"
        :total="total"
        :loading="loading"
        title="审计日志(只读)"
        @change="onPageChange"
        @refresh="fetchData"
      >
        <template #role="{ row }">
          <el-tag :type="ROLE_TAG[row.role] ?? 'info'" size="small">{{
            row.role
          }}</el-tag>
        </template>
        <template #target="{ row }">
          <span class="font-medium!"
            >{{ row.targetType }}({{ row.targetId }})</span
          >
        </template>
      </BusinessTable>
    </el-card>
  </div>
</template>
