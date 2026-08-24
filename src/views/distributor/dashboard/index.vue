<script setup lang="ts">
/**
 * 分销商工作台概览:统计卡 + 近期结算 + 公开佣金摘要(全部只读)
 */
import { computed, ref } from "vue";
import { getDistributorOverview } from "@/api/distributor";
import type { DistributorOverview } from "@/types/distributor";

defineOptions({ name: "DistributorDashboard" });

const overview = ref<DistributorOverview | null>(null);
const loading = ref(false);

async function fetchData() {
  loading.value = true;
  try {
    const res = await getDistributorOverview();
    overview.value = res.data;
  } finally {
    loading.value = false;
  }
}

const statCards = computed(() => [
  { label: "名下客户数", value: overview.value?.customerCount ?? "-" },
  {
    label: "待结算视频数",
    value: overview.value?.pendingSettlementCount ?? "-"
  },
  { label: "待结算图片数", value: overview.value?.pendingImageCount ?? "-" }
]);

const settlementColumns: TableColumnList = [
  { label: "结算时间", prop: "confirmedAt", minWidth: 160 },
  { label: "图片数", prop: "adjustedImageCount", width: 100, align: "right" },
  { label: "视频数", prop: "adjustedVideoCount", width: 100, align: "right" },
  { label: "状态", prop: "status", width: 90, slot: "status" }
];

fetchData();
</script>

<template>
  <div v-loading="loading">
    <!-- 统计卡 -->
    <el-row :gutter="16" class="mb-4!">
      <el-col v-for="c in statCards" :key="c.label" :span="8">
        <el-card shadow="never">
          <div class="flex flex-col gap-1!">
            <span class="text-gray-500!">{{ c.label }}</span>
            <span class="text-2xl! font-bold!">{{ c.value }}</span>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="16">
      <!-- 近期结算 -->
      <el-col :span="14">
        <el-card shadow="never">
          <template #header><span class="font-bold">近期结算</span></template>
          <BusinessTable
            :data="overview?.recentSettlements ?? []"
            :columns="settlementColumns"
            :total="overview?.recentSettlements?.length ?? 0"
            :loading="loading"
            title=""
          >
            <template #status>
              <el-tag type="success" size="small">已确认</el-tag>
            </template>
          </BusinessTable>
        </el-card>
      </el-col>

      <!-- 佣金 -->
      <el-col :span="10">
        <el-card shadow="never">
          <template #header><span class="font-bold">佣金</span></template>
          <el-empty description="请联系客服了解佣金详情" :image-size="60" />
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>
