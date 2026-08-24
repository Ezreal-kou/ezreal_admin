<script setup lang="ts">
/**
 * 管理首页:统计卡片 + 近 7 天任务趋势(ECharts) + 任务状态分布(饼图) + 异常任务列表 + 系统健康状态
 */
import { onBeforeUnmount, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import echarts from "@/plugins/echarts";
import {
  getAbnormalTasks,
  getAdminDashboardStats,
  getHealthStatus,
  getTaskStatusDistribution,
  getTaskTrend
} from "@/api/dashboard";
import type {
  DashboardStats,
  HealthStatus,
  TaskStatusDistribution,
  TaskTrend,
  VideoTask
} from "@/types/admin";
import {
  ASSET_STATUS_LABEL,
  GENERATION_STATUS_LABEL,
  SUBMISSION_STATUS_LABEL
} from "@/types/business";
import PointsTrend from "./components/PointsTrend.vue";

defineOptions({ name: "AdminDashboard" });

const router = useRouter();

const stats = ref<DashboardStats>({
  totalCustomers: 0,
  totalDistributors: 0,
  todayTasks: 0,
  pendingSettlementTasks: 0,
  abnormalTasks: 0
});
const health = ref<HealthStatus>({
  workerHealthy: true,
  dbHealthy: true,
  redisHealthy: true
});
const abnormalTasks = ref<VideoTask[]>([]);
const trend = ref<TaskTrend>({ dates: [], counts: [] });
const distribution = ref<TaskStatusDistribution>({ labels: [], values: [] });

const statCards = [
  {
    key: "totalCustomers",
    label: "客户总数",
    icon: "ep:user",
    color: "#409EFF"
  },
  {
    key: "totalDistributors",
    label: "分销商总数",
    icon: "ep:shop",
    color: "#67C23A"
  },
  {
    key: "todayTasks",
    label: "今日任务数",
    icon: "ep:video-camera",
    color: "#E6A23C"
  },
  {
    key: "pendingSettlementTasks",
    label: "待结算任务数",
    icon: "ep:wallet",
    color: "#F56C6C"
  },
  {
    key: "abnormalTasks",
    label: "异常任务数",
    icon: "ep:warning",
    color: "#E6A23C"
  }
] as const;

async function fetchAll() {
  const [statsRes, trendRes, distributionRes, healthRes, abnormalRes] =
    await Promise.all([
      getAdminDashboardStats(),
      getTaskTrend(),
      getTaskStatusDistribution(),
      getHealthStatus(),
      getAbnormalTasks(5)
    ]);
  stats.value = statsRes.data;
  trend.value = trendRes.data;
  distribution.value = distributionRes.data;
  health.value = healthRes.data;
  abnormalTasks.value = abnormalRes.data;
  renderCharts();
}

/* ------------------------- ECharts 折线图 + 饼图 ------------------------- */
const chartRef = ref<HTMLElement>();
const pieRef = ref<HTMLElement>();
let chart: ReturnType<typeof echarts.init> | null = null;
let pieChart: ReturnType<typeof echarts.init> | null = null;

function renderCharts() {
  if (chartRef.value) {
    chart ??= echarts.init(chartRef.value);
    chart.setOption({
      tooltip: { trigger: "axis" },
      legend: { data: ["任务数"], top: 0 },
      grid: { left: 8, right: 16, top: 36, bottom: 8, containLabel: true },
      xAxis: {
        type: "category",
        boundaryGap: false,
        data: trend.value.dates
      },
      yAxis: { type: "value", minInterval: 1 },
      series: [
        {
          name: "任务数",
          type: "line",
          smooth: true,
          data: trend.value.counts,
          itemStyle: { color: "#409EFF" },
          areaStyle: { opacity: 0.08 }
        }
      ]
    });
  }
  if (pieRef.value) {
    pieChart ??= echarts.init(pieRef.value);
    pieChart.setOption({
      tooltip: { trigger: "item" },
      legend: { bottom: 0 },
      series: [
        {
          name: "任务状态分布",
          type: "pie",
          radius: ["40%", "65%"],
          center: ["50%", "42%"],
          avoidLabelOverlap: true,
          label: { show: false },
          emphasis: { label: { show: true, fontSize: 16, fontWeight: "bold" } },
          data: distribution.value.labels.map((label, i) => ({
            name: label,
            value: distribution.value.values[i]
          }))
        }
      ]
    });
  }
}

function onResize() {
  chart?.resize();
  pieChart?.resize();
}

onMounted(() => {
  fetchAll();
  window.addEventListener("resize", onResize);
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", onResize);
  chart?.dispose();
  chart = null;
  pieChart?.dispose();
  pieChart = null;
});

/* ------------------------- 异常任务表格 ------------------------- */
const abnormalColumns: TableColumnList = [
  { label: "任务 ID", prop: "id", width: 130 },
  { label: "客户", prop: "customerName", minWidth: 90 },
  { label: "模型", prop: "modelDisplayNameSnapshot", minWidth: 130 },
  { label: "生成状态", prop: "generationStatus", width: 90, slot: "status" },
  {
    label: "提交状态",
    prop: "submissionStatus",
    minWidth: 120,
    slot: "submission"
  },
  { label: "资产状态", prop: "assetStatus", minWidth: 110, slot: "asset" },
  {
    label: "操作",
    prop: "operation",
    width: 90,
    fixed: "right",
    slot: "operation"
  }
];

function statusTagType(
  status: string
): "success" | "danger" | "warning" | "info" {
  const map: Record<string, "success" | "danger" | "warning" | "info"> = {
    FAILED: "danger",
    RUNNING: "warning",
    PENDING: "info",
    QUEUED: "info",
    SUCCEEDED: "success"
  };
  return map[status] ?? "info";
}

function goTasks() {
  router.push("/tasks");
}

/* ------------------------- 健康状态 ------------------------- */
const healthItems = [
  { key: "workerHealthy", label: "Worker 服务" },
  { key: "dbHealthy", label: "数据库" },
  { key: "redisHealthy", label: "Redis 缓存" },
  { key: "upstream59aiHealthy", label: "59AIAPI 服务" }
] as const;
</script>

<template>
  <div>
    <!-- 统计卡片 -->
    <div class="flex flex-wrap gap-4! mb-4!">
      <el-card
        v-for="card in statCards"
        :key="card.key"
        shadow="never"
        class="flex-1! min-w-[220px]!"
      >
        <div class="flex items-center">
          <div
            class="w-12! h-12! rounded-lg flex-c mr-4!"
            :style="{ backgroundColor: `${card.color}1A`, color: card.color }"
          >
            <el-icon :size="24"
              ><IconifyIconOnline :icon="card.icon"
            /></el-icon>
          </div>
          <div>
            <p class="text-sm! text-gray-400!">{{ card.label }}</p>
            <p class="text-2xl! font-bold! mt-1!">{{ stats[card.key] }}</p>
          </div>
        </div>
      </el-card>
    </div>

    <el-row :gutter="16">
      <!-- 任务趋势 -->
      <el-col :xs="24" :lg="14">
        <el-card shadow="never" class="mb-4!">
          <template #header>
            <span class="font-bold">近 7 天任务趋势</span>
          </template>
          <div ref="chartRef" class="h-[320px]! w-full!" />
        </el-card>
      </el-col>

      <!-- 任务状态分布 -->
      <el-col :xs="24" :lg="10">
        <el-card shadow="never" class="mb-4!">
          <template #header>
            <span class="font-bold">任务状态分布</span>
          </template>
          <div ref="pieRef" class="h-[320px]! w-full!" />
        </el-card>
      </el-col>
    </el-row>

    <!-- 积分趋势(近 7/30/90 天充值/消耗折线图),位于系统健康状态上方 -->
    <PointsTrend />

    <el-row :gutter="16">
      <!-- 系统健康 -->
      <el-col :xs="24" :lg="8">
        <el-card shadow="never" class="mb-4!">
          <template #header>
            <span class="font-bold">系统健康状态</span>
          </template>
          <template v-for="item in healthItems" :key="item.key">
            <div
              v-if="health[item.key] !== undefined"
              class="flex items-center justify-between py-3! border-b! border-[var(--pure-border-color)] last:border-none!"
            >
              <span>{{ item.label }}</span>
              <el-tag
                :type="health[item.key] ? 'success' : 'danger'"
                effect="light"
              >
                {{ health[item.key] ? "正常" : "异常" }}
              </el-tag>
            </div>
          </template>
        </el-card>
      </el-col>

      <!-- 异常任务列表 -->
      <el-col :xs="24" :lg="16">
        <el-card shadow="never" class="mb-4!">
          <template #header>
            <span class="font-bold">异常任务(最近 5 条)</span>
          </template>
          <BusinessTable
            :data="abnormalTasks"
            :columns="abnormalColumns"
            :total="abnormalTasks.length"
            :loading="false"
            :page-size="5"
            title=""
          >
            <template #status="{ row }">
              <el-tag
                :type="statusTagType(row.generationStatus)"
                size="small"
                >{{ GENERATION_STATUS_LABEL[row.generationStatus] }}</el-tag
              >
            </template>
            <template #submission="{ row }">
              <el-tag
                v-if="
                  row.submissionStatus === 'SUBMISSION_UNKNOWN' ||
                  row.submissionStatus === 'SUBMISSION_FAILED'
                "
                type="danger"
                size="small"
                >{{ SUBMISSION_STATUS_LABEL[row.submissionStatus] }}</el-tag
              >
              <span v-else>{{
                SUBMISSION_STATUS_LABEL[row.submissionStatus]
              }}</span>
            </template>
            <template #asset="{ row }">
              <el-tag
                v-if="
                  row.assetStatus === 'DOWNLOAD_FAILED' ||
                  row.assetStatus === 'EXPIRED'
                "
                type="danger"
                size="small"
                >{{ ASSET_STATUS_LABEL[row.assetStatus] }}</el-tag
              >
              <span v-else>{{ ASSET_STATUS_LABEL[row.assetStatus] }}</span>
            </template>
            <template #operation>
              <el-button link type="primary" @click="goTasks">去处理</el-button>
            </template>
          </BusinessTable>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>
