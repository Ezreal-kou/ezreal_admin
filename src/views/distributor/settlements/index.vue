<script setup lang="ts">
/**
 * 结算记录 —— 列表 + 结算详情(含任务明细)
 * 金额字段为分(fen),统一按 ￥xx.xx(元) 展示
 */
import { ref } from "vue";
import { getSettlementDetail, getSettlements } from "@/api/distributor";
import type { Settlement, SettlementSummary } from "@/types/distributor";
import { DURATION_BUCKET_LABEL } from "@/types/business";

defineOptions({ name: "DistributorSettlements" });

const dataList = ref<SettlementSummary[]>([]);
const loading = ref(false);

const columns: TableColumnList = [
  { label: "结算 ID", prop: "id", width: 110 },
  { label: "确认时间", prop: "confirmedAt", minWidth: 170 },
  {
    label: "折算视频数",
    prop: "adjustedVideoCount",
    width: 100,
    align: "right"
  },
  {
    label: "折算图片数",
    prop: "adjustedImageCount",
    width: 100,
    align: "right"
  },
  {
    label: "金额",
    prop: "settlementAmountFen",
    width: 140,
    align: "right",
    slot: "amount"
  },
  { label: "状态", prop: "status", width: 90, slot: "status" },
  {
    label: "操作",
    prop: "operation",
    width: 100,
    fixed: "right",
    slot: "operation"
  }
];

async function fetchData() {
  loading.value = true;
  try {
    const res = await getSettlements();
    dataList.value = res.data;
  } finally {
    loading.value = false;
  }
}

/* ------------------------- 结算详情 ------------------------- */
const detailVisible = ref(false);
const detail = ref<Settlement | null>(null);
const detailLoading = ref(false);

const itemColumns: TableColumnList = [
  { label: "类型", prop: "kind", width: 80, slot: "itemKind" },
  { label: "模型", prop: "modelDisplayName", minWidth: 170 },
  { label: "时长桶", prop: "durationBucket", width: 90, slot: "itemBucket" },
  { label: "折算数量", prop: "count", width: 90, align: "right" },
  {
    label: "小计",
    prop: "subtotalFen",
    width: 130,
    align: "right",
    slot: "subtotal"
  }
];

async function openDetail(row: SettlementSummary) {
  detailVisible.value = true;
  detailLoading.value = true;
  detail.value = null;
  try {
    const res = await getSettlementDetail(row.id);
    detail.value = res.data;
  } finally {
    detailLoading.value = false;
  }
}

fetchData();
</script>

<template>
  <div>
    <el-card shadow="never">
      <BusinessTable
        :data="dataList"
        :columns="columns"
        :total="dataList.length"
        :loading="loading"
        title="结算记录"
      >
        <template #amount="{ row }">
          <span class="font-medium!"
            >￥{{ (row.settlementAmountFen / 100).toFixed(2) }}</span
          >
        </template>
        <template #status="{ row }">
          <el-tag type="success" size="small">已确认</el-tag>
        </template>
        <template #operation="{ row }">
          <el-button link type="primary" @click="openDetail(row)"
            >详情</el-button
          >
        </template>
      </BusinessTable>
    </el-card>

    <!-- 结算详情 -->
    <el-dialog
      v-model="detailVisible"
      title="结算详情"
      width="680px"
      destroy-on-close
    >
      <div v-loading="detailLoading">
        <template v-if="detail">
          <el-descriptions :column="2" border size="small" class="mb-4!">
            <el-descriptions-item label="结算 ID">{{
              detail.id
            }}</el-descriptions-item>
            <el-descriptions-item label="状态">
              <el-tag type="success" size="small">已确认</el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="确认时间">{{
              detail.confirmedAt
            }}</el-descriptions-item>
            <el-descriptions-item label="折算视频数">{{
              detail.adjustedVideoCount
            }}</el-descriptions-item>
            <el-descriptions-item label="折算图片数">{{
              detail.adjustedImageCount ?? 0
            }}</el-descriptions-item>
            <el-descriptions-item label="结算金额">
              <span class="font-medium!"
                >￥{{ (detail.settlementAmountFen / 100).toFixed(2) }}</span
              >
            </el-descriptions-item>
          </el-descriptions>
          <BusinessTable
            :data="detail.items"
            :columns="itemColumns"
            :total="detail.items.length"
            title="结算明细"
          >
            <template #itemKind="{ row }">
              <el-tag
                :type="row.kind === 'IMAGE' ? 'success' : 'info'"
                size="small"
                effect="light"
              >
                {{ row.kind === "IMAGE" ? "图片" : "视频" }}
              </el-tag>
            </template>
            <template #itemBucket="{ row }">
              {{
                row.kind === "IMAGE"
                  ? "—"
                  : DURATION_BUCKET_LABEL[row.durationBucket]
              }}
            </template>
            <template #subtotal="{ row }">
              <span class="font-medium!"
                >￥{{ (row.subtotalFen / 100).toFixed(2) }}</span
              >
            </template>
          </BusinessTable>
        </template>
      </div>
    </el-dialog>
  </div>
</template>
