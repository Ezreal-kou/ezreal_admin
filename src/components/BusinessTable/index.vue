<script setup lang="ts">
/**
 * BusinessTable —— 业务表格封装
 * 基于 `@pureadmin/table` 的 <Table> + <PureTableBar>,内置分页状态
 * 用法:
 *   <BusinessTable :data="list" :columns="columns" :total="total" :loading="loading" v-model:page="page" v-model:page-size="pageSize" @change="fetchData" @refresh="fetchData">
 *     <template #buttons> <el-button type="primary">新增</el-button> </template>
 *     <template #operation="{ row }"> <el-button link @click="edit(row)">编辑</el-button> </template>
 *   </BusinessTable>
 * 其中 #operation 等列插槽会透传给 <Table>(与 columns 中 slot 字段对应)
 */
import { reactive, ref, watch } from "vue";
import PureTable from "@pureadmin/table";
import { PureTableBar } from "@/components/RePureTableBar";

defineOptions({ name: "BusinessTable" });

const props = withDefaults(
  defineProps<{
    data: Array<Record<string, any>>;
    columns: TableColumnList;
    total?: number;
    loading?: boolean;
    title?: string;
    border?: boolean;
    stripe?: boolean;
    rowKey?: string;
    pageSizes?: number[];
    tableKey?: string;
  }>(),
  {
    total: 0,
    loading: false,
    title: "列表",
    border: true,
    stripe: false,
    rowKey: "id",
    pageSizes: () => [10, 20, 50, 100],
    tableKey: "0"
  }
);

const page = defineModel<number>("page", { default: 1 });
const pageSize = defineModel<number>("pageSize", { default: 10 });

const emit = defineEmits<{
  change: [payload: { page: number; pageSize: number }];
  refresh: [];
}>();

const tableRef = ref();

/** 透传给 <PureTableBar> / <Table> 的分页配置(稳定 reactive,由 watch 同步) */
const pagination = reactive({
  total: props.total,
  pageSize: pageSize.value,
  currentPage: page.value,
  layout: "total, sizes, prev, pager, next, jumper",
  pageSizes: props.pageSizes,
  background: true
});

watch(
  () => props.total,
  val => (pagination.total = val)
);

watch(page, val => (pagination.currentPage = val));

watch(pageSize, val => (pagination.pageSize = val));

function handleCurrentChange(current: number) {
  page.value = current;
  emit("change", { page: page.value, pageSize: pageSize.value });
}

function handleSizeChange(size: number) {
  pageSize.value = size;
  page.value = 1;
  emit("change", { page: page.value, pageSize: size });
}

function handleRefresh() {
  emit("refresh");
}

/** 透传列插槽到 <Table>(排除 PureTableBar 已消费的 default / buttons) */
function isForwardable(name: string) {
  return name !== "default" && name !== "buttons";
}
</script>

<template>
  <PureTableBar
    :title="title"
    :columns="columns"
    :table-ref="tableRef"
    :table-key="tableKey"
    @refresh="handleRefresh"
  >
    <template #buttons>
      <slot name="buttons" />
    </template>
    <template #default="barScope">
      <PureTable
        ref="tableRef"
        v-bind="$attrs"
        :data="data"
        :columns="barScope.dynamicColumns"
        :size="barScope.size"
        :loading="loading"
        :border="border"
        :stripe="stripe"
        :row-key="rowKey"
        :pagination="pagination"
        @page-current-change="handleCurrentChange"
        @page-size-change="handleSizeChange"
      >
        <template v-for="(_, name) in $slots" #[name]="slotScope">
          <slot v-if="isForwardable(name)" :name="name" v-bind="slotScope" />
        </template>
      </PureTable>
    </template>
  </PureTableBar>
</template>
