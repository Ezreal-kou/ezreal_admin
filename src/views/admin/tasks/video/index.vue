<script setup lang="ts">
/**
 * 视频任务运维:队列健康卡片 + 任务列表 + 详情 / 重试下载 / 人工标记
 * 重试下载仅 assetStatus = DOWNLOAD_FAILED 可用;人工标记仅 SUPER_ADMIN
 */
import { computed, reactive, ref } from "vue";
import {
  ElMessage,
  ElMessageBox,
  type FormInstance,
  type FormRules
} from "element-plus";
import { useUserStoreHook } from "@/store/modules/user";
import {
  getQueueHealth,
  getTaskDetail,
  getTasks,
  markTask,
  retryDownload
} from "@/api/tasks";
import { getCustomerOptions } from "@/api/customers";
import type { GenerationStatus } from "@/types/business";
import type { QueueHealth, VideoTask, VideoTaskDetail } from "@/types/admin";
import type { BusinessSearchItem } from "@/types/business";
import {
  ASSET_STATUS_LABEL,
  DURATION_BUCKET_LABEL,
  GENERATION_STATUS_LABEL,
  SUBMISSION_STATUS_LABEL
} from "@/types/business";

defineOptions({ name: "AdminTasks" });

const isSuperAdmin = computed(() =>
  useUserStoreHook().roles.includes("SUPER_ADMIN")
);

/* ------------------------- 队列健康 ------------------------- */
const queueHealth = ref<QueueHealth | null>(null);

const healthCards = computed(() => [
  {
    label: "可用 Worker",
    value: queueHealth.value?.availableWorkers ?? "-",
    type: "primary"
  },
  {
    label: "队列长度(排队)",
    value: queueHealth.value?.queueLength ?? "-",
    type: "warning"
  },
  {
    label: "生成中",
    value: queueHealth.value?.processingCount ?? "-",
    type: "primary"
  },
  {
    label: "延迟任务",
    value: queueHealth.value?.delayedCount ?? "-",
    type: "danger"
  }
]);

async function fetchHealth() {
  const res = await getQueueHealth();
  queueHealth.value = res.data;
}

/* ------------------------- 任务列表 ------------------------- */
const dataList = ref<VideoTask[]>([]);
const loading = ref(false);
const total = ref(0);
const page = ref(1);
const pageSize = ref(10);
const customerOptions = ref<Array<{ id: string; username: string }>>([]);

const searchItems: BusinessSearchItem[] = [
  { prop: "id", label: "任务 ID", type: "input", placeholder: "请输入任务 ID" },
  {
    prop: "customerId",
    label: "客户",
    type: "select",
    placeholder: "请选择客户"
  },
  {
    prop: "status",
    label: "生成状态",
    type: "multi-select",
    placeholder: "可多选",
    options: Object.entries(GENERATION_STATUS_LABEL).map(([value, label]) => ({
      label,
      value
    }))
  },
  {
    prop: "submissionStatus",
    label: "提交状态",
    type: "multi-select",
    placeholder: "可多选",
    options: Object.entries(SUBMISSION_STATUS_LABEL).map(([value, label]) => ({
      label,
      value
    }))
  },
  {
    prop: "assetStatus",
    label: "资产状态",
    type: "multi-select",
    placeholder: "可多选",
    options: Object.entries(ASSET_STATUS_LABEL).map(([value, label]) => ({
      label,
      value
    }))
  },
  { prop: "createdAtRange", label: "创建时间", type: "date-range" }
];

const searchModel = reactive<Record<string, any>>({});

const columns: TableColumnList = [
  { label: "任务 ID", prop: "id", width: 110 },
  { label: "客户", prop: "customerName", minWidth: 100 },
  { label: "模型", prop: "modelDisplayNameSnapshot", minWidth: 150 },
  { label: "时长桶", prop: "durationBucket", width: 90, slot: "bucket" },
  { label: "秒数", prop: "seconds", width: 80, align: "right" },
  { label: "画幅", prop: "aspectRatio", width: 80 },
  { label: "生成状态", prop: "generationStatus", width: 100, slot: "status" },
  {
    label: "提交状态",
    prop: "submissionStatus",
    width: 110,
    slot: "submission"
  },
  { label: "资产状态", prop: "assetStatus", width: 100, slot: "asset" },
  { label: "进度", prop: "progress", width: 110, slot: "progress" },
  { label: "Provider 任务 ID", prop: "providerTaskId", width: 140 },
  { label: "创建时间", prop: "createdAt", minWidth: 150 },
  {
    label: "操作",
    prop: "operation",
    width: 200,
    fixed: "right",
    slot: "operation"
  }
];

/** 生成状态标签颜色(PENDING/QUEUED→info、RUNNING→warning、SUCCEEDED→success、FAILED→danger) */
const STATUS_TAG: Record<
  string,
  "success" | "danger" | "warning" | "info" | "primary"
> = {
  PENDING: "info",
  QUEUED: "info",
  RUNNING: "warning",
  SUCCEEDED: "success",
  FAILED: "danger"
};

/** 人工标记可选目标状态(仅 SUCCEEDED / FAILED) */
const MARK_STATUS_OPTIONS = [
  { label: GENERATION_STATUS_LABEL.SUCCEEDED, value: "SUCCEEDED" },
  { label: GENERATION_STATUS_LABEL.FAILED, value: "FAILED" }
];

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
    const res = await getTasks({
      page: page.value,
      pageSize: pageSize.value,
      id: searchModel.id,
      customerId: searchModel.customerId,
      status: searchModel.status || [],
      submissionStatus: searchModel.submissionStatus || [],
      assetStatus: searchModel.assetStatus || [],
      createdAtRange
    });
    dataList.value = res.data.list;
    total.value = res.data.total;
  } finally {
    loading.value = false;
  }
}

async function loadCustomerOptions() {
  const res = await getCustomerOptions();
  customerOptions.value = res.data;
  const item = searchItems.find(i => i.prop === "customerId");
  if (item)
    item.options = res.data.map(c => ({ label: c.username, value: c.id }));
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

/* ------------------------- 任务详情 ------------------------- */
const detailVisible = ref(false);
const detail = ref<VideoTaskDetail | null>(null);
const detailLoading = ref(false);

async function openDetail(row: VideoTask) {
  detailVisible.value = true;
  detailLoading.value = true;
  detail.value = null;
  try {
    const res = await getTaskDetail(row.id);
    detail.value = res.data;
  } finally {
    detailLoading.value = false;
  }
}

/* ------------------------- 重试下载 ------------------------- */
async function onRetryDownload(row: VideoTask) {
  const confirmed = await ElMessageBox.confirm(
    `确认重试任务「${row.id}」的视频下载?`,
    "提示",
    { type: "warning" }
  ).catch(() => false);
  if (!confirmed) return;
  const res = await retryDownload(row.id);
  if (res.code === 200) {
    ElMessage.success("已重新进入下载队列");
    fetchData();
  } else {
    ElMessage.error(res.message);
  }
}

/* ------------------------- 人工标记 ------------------------- */
const markVisible = ref(false);
const markFormRef = ref<FormInstance>();
const markForm = reactive({
  id: "",
  status: "SUCCEEDED" as GenerationStatus,
  remark: ""
});
const markRules: FormRules = {
  status: [{ required: true, message: "请选择目标状态", trigger: "change" }],
  remark: [{ required: true, message: "请填写备注", trigger: "blur" }]
};

function openMark(row: VideoTask) {
  Object.assign(markForm, { id: row.id, status: "SUCCEEDED", remark: "" });
  markVisible.value = true;
}

function submitMark() {
  markFormRef.value?.validate(async valid => {
    if (!valid) return;
    const res = await markTask(markForm.id, {
      status: markForm.status,
      remark: markForm.remark
    });
    if (res.code === 200) {
      ElMessage.success("标记成功");
      markVisible.value = false;
      fetchData();
    } else {
      ElMessage.error(res.message);
    }
  });
}

/* ------------------------- 初始化 ------------------------- */
fetchHealth();
fetchData();
loadCustomerOptions();
</script>

<template>
  <div>
    <!-- 队列健康 -->
    <el-row :gutter="16" class="mb-4!">
      <el-col v-for="c in healthCards" :key="c.label" :span="6">
        <el-card shadow="never">
          <div class="flex items-center justify-between">
            <span class="text-gray-500!">{{ c.label }}</span>
            <span class="text-xl! font-bold!">{{ c.value }}</span>
          </div>
        </el-card>
      </el-col>
    </el-row>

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
        title="视频任务列表"
        @change="onPageChange"
        @refresh="fetchData"
      >
        <template #bucket="{ row }">
          {{ DURATION_BUCKET_LABEL[row.durationBucket] }}
        </template>
        <template #status="{ row }">
          <el-tag :type="STATUS_TAG[row.generationStatus]" size="small">{{
            GENERATION_STATUS_LABEL[row.generationStatus]
          }}</el-tag>
        </template>
        <template #submission="{ row }">
          <el-tag
            :type="
              row.submissionStatus === 'SUBMITTED'
                ? 'success'
                : row.submissionStatus === 'SUBMISSION_FAILED' ||
                    row.submissionStatus === 'SUBMISSION_UNKNOWN'
                  ? 'danger'
                  : 'info'
            "
            size="small"
          >
            {{ SUBMISSION_STATUS_LABEL[row.submissionStatus] }}
          </el-tag>
        </template>
        <template #asset="{ row }">
          <el-tag
            :type="
              row.assetStatus === 'READY'
                ? 'success'
                : row.assetStatus === 'DOWNLOAD_FAILED'
                  ? 'danger'
                  : row.assetStatus === 'EXPIRED'
                    ? 'info'
                    : row.assetStatus === 'DOWNLOAD_PENDING'
                      ? 'info'
                      : 'warning'
            "
            size="small"
          >
            {{ ASSET_STATUS_LABEL[row.assetStatus] }}
          </el-tag>
        </template>
        <template #progress="{ row }">
          <el-progress :percentage="row.progress" :stroke-width="6" />
        </template>
        <template #operation="{ row }">
          <el-button link type="primary" @click="openDetail(row)"
            >详情</el-button
          >
          <el-button
            v-permission="'task:retry-download'"
            :disabled="row.assetStatus !== 'DOWNLOAD_FAILED'"
            link
            type="warning"
            @click="onRetryDownload(row)"
          >
            重试下载
          </el-button>
          <el-button
            :disabled="!isSuperAdmin"
            link
            type="danger"
            @click="openMark(row)"
            >标记</el-button
          >
        </template>
      </BusinessTable>
    </el-card>

    <!-- 任务详情 -->
    <el-dialog v-model="detailVisible" title="任务详情" width="640px">
      <div v-loading="detailLoading">
        <el-descriptions v-if="detail" :column="2" border size="small">
          <el-descriptions-item label="任务 ID">{{
            detail.id
          }}</el-descriptions-item>
          <el-descriptions-item label="客户">{{
            detail.customerName
          }}</el-descriptions-item>
          <el-descriptions-item label="模型">{{
            detail.modelDisplayNameSnapshot
          }}</el-descriptions-item>
          <el-descriptions-item label="时长桶"
            >{{ DURATION_BUCKET_LABEL[detail.durationBucket] }} /
            {{ detail.seconds }}s</el-descriptions-item
          >
          <el-descriptions-item label="画幅">{{
            detail.aspectRatio
          }}</el-descriptions-item>
          <el-descriptions-item label="生成状态">
            <el-tag :type="STATUS_TAG[detail.generationStatus]" size="small">{{
              GENERATION_STATUS_LABEL[detail.generationStatus]
            }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="提交状态">{{
            SUBMISSION_STATUS_LABEL[detail.submissionStatus]
          }}</el-descriptions-item>
          <el-descriptions-item label="资产状态">{{
            ASSET_STATUS_LABEL[detail.assetStatus]
          }}</el-descriptions-item>
          <el-descriptions-item label="进度"
            >{{ detail.progress }}%</el-descriptions-item
          >
          <el-descriptions-item label="Provider 任务 ID">{{
            detail.providerTaskId || "-"
          }}</el-descriptions-item>
          <el-descriptions-item label="队列投递">{{
            detail.queueDeliveryStatus
          }}</el-descriptions-item>
          <el-descriptions-item label="下载尝试次数">{{
            detail.downloadAttempts
          }}</el-descriptions-item>
          <el-descriptions-item label="创建时间">{{
            detail.createdAt
          }}</el-descriptions-item>
          <el-descriptions-item label="结算时间">{{
            detail.settledAt || "-"
          }}</el-descriptions-item>
          <el-descriptions-item label="佣金基数快照"
            >{{ detail.commissionBaseFenSnapshot }} 分</el-descriptions-item
          >
          <el-descriptions-item label="短单折扣快照"
            >{{ detail.shortDiscountBpsSnapshot }} bps</el-descriptions-item
          >
          <el-descriptions-item label="私有结算比例快照"
            >{{
              detail.privateSettlementRateBpsSnapshot
            }}
            %</el-descriptions-item
          >
          <el-descriptions-item label="Trace ID" :span="2">{{
            detail.traceId
          }}</el-descriptions-item>
          <el-descriptions-item label="提示词" :span="2">{{
            detail.prompt
          }}</el-descriptions-item>
          <el-descriptions-item
            v-if="detail.providerError"
            label="Provider 错误"
            :span="2"
          >
            <span class="text-red-500!">{{ detail.providerError }}</span>
          </el-descriptions-item>
          <el-descriptions-item
            v-if="detail.downloadError"
            label="下载错误"
            :span="2"
          >
            <span class="text-red-500!">{{ detail.downloadError }}</span>
          </el-descriptions-item>
          <el-descriptions-item
            v-if="detail.errorMessage"
            label="错误信息"
            :span="2"
          >
            <span class="text-red-500!">{{ detail.errorMessage }}</span>
          </el-descriptions-item>
        </el-descriptions>
      </div>
    </el-dialog>

    <!-- 人工标记 -->
    <el-dialog
      v-model="markVisible"
      title="人工标记任务状态"
      width="460px"
      destroy-on-close
    >
      <el-alert
        title="人工标记会覆盖任务当前状态,请谨慎操作"
        type="warning"
        show-icon
        class="mb-4!"
      />
      <el-form
        ref="markFormRef"
        :model="markForm"
        :rules="markRules"
        label-width="100px"
      >
        <el-form-item label="目标状态" prop="status">
          <el-select
            v-model="markForm.status"
            placeholder="请选择状态"
            style="width: 100%"
          >
            <el-option
              v-for="opt in MARK_STATUS_OPTIONS"
              :key="opt.value"
              :label="opt.label"
              :value="opt.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input
            v-model="markForm.remark"
            type="textarea"
            :rows="2"
            placeholder="必填,将写入任务错误信息"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="markVisible = false">取消</el-button>
        <el-button type="danger" :disabled="!isSuperAdmin" @click="submitMark"
          >确认标记</el-button
        >
      </template>
    </el-dialog>
  </div>
</template>
