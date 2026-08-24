<script setup lang="ts">
/**
 * 待结算与预计金额 —— 只展示折算后数据,不暴露 rawCount / 私有比例
 * estimatedAmount 单位为元(两位小数)
 */
import { computed, ref } from "vue";
import { getPendingSettlement } from "@/api/distributor";
import type { PendingSettlementTask } from "@/types/distributor";
import { DURATION_BUCKET_LABEL } from "@/types/business";

defineOptions({ name: "DistributorPending" });

const dataList = ref<PendingSettlementTask[]>([]);
const pendingCount = ref(0);
const estimatedAmount = ref(0);
const loading = ref(false);

const statCards = computed(() => [
  { label: "待结算任务数", value: pendingCount.value },
  { label: "预计结算金额(元)", value: `￥${estimatedAmount.value.toFixed(2)}` }
]);

const columns: TableColumnList = [
  { label: "任务 ID", prop: "taskId", width: 120 },
  { label: "类型", prop: "kind", width: 80, slot: "kind" },
  { label: "模型", prop: "modelDisplayNameSnapshot", minWidth: 170 },
  {
    label: "时长桶",
    prop: "durationBucket",
    width: 90,
    slot: "durationBucket"
  },
  { label: "数量", prop: "count", width: 70, align: "right" },
  {
    label: "单位佣金(分)",
    prop: "unitCommissionFen",
    width: 120,
    align: "right"
  },
  { label: "创建时间", prop: "createdAt", minWidth: 170 }
];

async function fetchData() {
  loading.value = true;
  try {
    const res = await getPendingSettlement();
    dataList.value = res.data.list;
    pendingCount.value = res.data.pendingCount;
    estimatedAmount.value = res.data.estimatedAmount;
  } finally {
    loading.value = false;
  }
}

fetchData();
</script>

<template>
  <div>
    <el-row :gutter="16" class="mb-4!">
      <el-col v-for="c in statCards" :key="c.label" :span="8">
        <el-card shadow="never">
          <div class="flex flex-col gap-1!">
            <span class="text-gray-500!">{{ c.label }}</span>
            <span class="text-2xl! font-bold!">{{ c.value }}</span>
          </div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="never">
          <div class="flex flex-col gap-1!">
            <span class="text-gray-500!">说明</span>
            <span class="text-sm! text-gray-400!"
              >按公开佣金与折扣折算,最终以平台确认为准</span
            >
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="never">
      <BusinessTable
        :data="dataList"
        :columns="columns"
        :total="dataList.length"
        :loading="loading"
        title="待结算任务明细"
      >
        <template #kind="{ row }">
          <el-tag
            :type="row.kind === 'IMAGE' ? 'success' : 'info'"
            size="small"
            effect="light"
          >
            {{ row.kind === "IMAGE" ? "图片" : "视频" }}
          </el-tag>
        </template>
        <template #durationBucket="{ row }">
          {{
            row.kind === "IMAGE"
              ? "—"
              : DURATION_BUCKET_LABEL[row.durationBucket]
          }}
        </template>
        <template #count="{ row }">
          {{ row.kind === "IMAGE" ? row.count : "1" }}
        </template>
      </BusinessTable>
    </el-card>
  </div>
</template>
