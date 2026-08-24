<script setup lang="ts">
/**
 * 积分趋势:近 7/30/90 天每日积分充值/消耗折线图(ECharts)
 * 数据源:GET /admin/dashboard/points-trend
 * 位于管理首页「系统健康状态」上方,自取数据、右上角切换天数、空数据展示空状态。
 */
import { nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import echarts from "@/plugins/echarts";
import { getPointsTrend } from "@/api/dashboard";
import type { PointsTrendData } from "@/types/dashboard";

defineOptions({ name: "AdminDashboardPointsTrend" });

const chartRef = ref<HTMLElement>();
let chart: ReturnType<typeof echarts.init> | null = null;
const range = ref(30);
const loading = ref(false);
const hasData = ref(true);

/** chartRef(v-if 切换)后元素可能重建,需对当前 DOM 重新 init */
function ensureChart() {
  const el = chartRef.value;
  if (!el) return null;
  if (chart && chart.getDom() !== el) {
    chart.dispose();
    chart = null;
  }
  chart ??= echarts.init(el);
  return chart;
}

function renderChart(data: PointsTrendData) {
  const noData =
    data.recharge.every(v => !v) && data.consumption.every(v => !v);
  hasData.value = !noData;
  const instance = ensureChart();
  if (!instance || noData) return;

  instance.setOption(
    {
      tooltip: {
        trigger: "axis",
        formatter: (params: any[]) => {
          if (!params?.length) return "";
          let html = `<div style="font-weight:600;">${params[0].axisValue}</div>`;
          params.forEach(p => {
            html += `<div>${p.marker} ${p.seriesName}:<strong>${p.value}</strong> 积分</div>`;
          });
          return html;
        }
      },
      legend: {
        data: ["充值积分", "消耗积分"],
        textStyle: { color: "rgba(255,255,255,0.8)" },
        top: 0,
        right: 0
      },
      grid: { left: 60, right: 20, bottom: 30, top: 40 },
      xAxis: {
        type: "category",
        data: data.dates,
        axisLine: { lineStyle: { color: "rgba(255,255,255,0.1)" } },
        axisLabel: { color: "rgba(255,255,255,0.5)" }
      },
      yAxis: {
        type: "value",
        name: "积分",
        nameTextStyle: { color: "rgba(255,255,255,0.5)" },
        splitLine: { lineStyle: { color: "rgba(255,255,255,0.05)" } },
        axisLabel: { color: "rgba(255,255,255,0.5)" }
      },
      series: [
        {
          name: "充值积分",
          type: "line",
          smooth: true,
          symbol: "circle",
          symbolSize: 8,
          lineStyle: { color: "#67c23a", width: 2 },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: "rgba(103, 194, 58, 0.3)" },
              { offset: 1, color: "rgba(103, 194, 58, 0)" }
            ])
          },
          data: data.recharge
        },
        {
          name: "消耗积分",
          type: "line",
          smooth: true,
          symbol: "diamond",
          symbolSize: 8,
          lineStyle: { color: "#f56c6c", width: 2 },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: "rgba(245, 108, 108, 0.3)" },
              { offset: 1, color: "rgba(245, 108, 108, 0)" }
            ])
          },
          data: data.consumption
        }
      ]
    },
    true
  );
}

async function fetchData() {
  loading.value = true;
  try {
    const res = await getPointsTrend({ days: range.value });
    if (res.code === 200) {
      renderChart(res.data);
    }
  } finally {
    loading.value = false;
  }
}

function onResize() {
  chart?.resize();
}

onMounted(() => {
  nextTick(() => {
    fetchData();
    window.addEventListener("resize", onResize);
  });
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", onResize);
  chart?.dispose();
  chart = null;
});
</script>

<template>
  <el-card shadow="never" class="mb-4!">
    <template #header>
      <div class="flex items-center justify-between">
        <span class="font-bold">📈 积分趋势（近{{ range }}天）</span>
        <el-radio-group v-model="range" size="small" @change="fetchData">
          <el-radio-button :value="7">7天</el-radio-button>
          <el-radio-button :value="30">30天</el-radio-button>
          <el-radio-button :value="90">90天</el-radio-button>
        </el-radio-group>
      </div>
    </template>
    <div v-loading="loading">
      <div v-if="hasData" ref="chartRef" class="h-[300px]! w-full!" />
      <el-empty v-else description="平台暂无积分记录" :image-size="80" />
    </div>
  </el-card>
</template>
