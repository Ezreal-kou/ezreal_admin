<script setup lang="ts">
/**
 * 图片任务运维:任务列表 + 详情 / 人工标记
 * 数据源:c_generation_records 中 type=image 的记录(与视频任务完全独立,无队列健康卡片/重试下载)
 * 人工标记仅 SUPER_ADMIN;图片任务计费在生成完成时已幂等结算,标记仅覆盖展示状态
 */
import { computed, reactive, ref, watch } from "vue";
import { ElMessage, type FormInstance, type FormRules } from "element-plus";
import { useUserStoreHook } from "@/store/modules/user";
import { getImageTaskDetail, getImageTasks, markImageTask } from "@/api/tasks";
import { http } from "@/utils/http";
import type { BusinessSearchItem } from "@/types/business";
import type { ImageTask, ImageTaskDetail } from "@/types/image-task";
import {
  IMAGE_ASSET_STATUS_LABEL,
  IMAGE_ASSET_STATUS_TAG,
  IMAGE_STATUS_LABEL,
  IMAGE_STATUS_OPTIONS,
  IMAGE_STATUS_TAG
} from "@/types/image-task";

defineOptions({ name: "AdminImageTasks" });

const isSuperAdmin = computed(() =>
  useUserStoreHook().roles.includes("SUPER_ADMIN")
);

/* ------------------------- 任务列表 ------------------------- */
const dataList = ref<ImageTask[]>([]);
const loading = ref(false);
const total = ref(0);
const page = ref(1);
const pageSize = ref(10);

const searchItems: BusinessSearchItem[] = [
  { prop: "id", label: "任务 ID", type: "input", placeholder: "请输入任务 ID" },
  {
    prop: "customerName",
    label: "客户名",
    type: "input",
    placeholder: "请输入客户名"
  },
  {
    prop: "generationStatus",
    label: "生成状态",
    type: "multi-select",
    placeholder: "可多选",
    options: IMAGE_STATUS_OPTIONS
  },
  { prop: "createdAtRange", label: "创建时间", type: "date-range" }
];

const searchModel = reactive<Record<string, any>>({});

const columns: TableColumnList = [
  { label: "任务 ID", prop: "id", width: 110 },
  { label: "客户", prop: "customerName", minWidth: 110 },
  { label: "模型", prop: "modelDisplayName", minWidth: 130 },
  { label: "画幅", prop: "aspectRatio", width: 80 },
  { label: "质量", prop: "quality", width: 80, slot: "quality" },
  { label: "数量", prop: "count", width: 80, align: "right" },
  { label: "生成状态", prop: "generationStatus", width: 100, slot: "status" },
  { label: "资产状态", prop: "assetStatus", width: 100, slot: "asset" },
  { label: "创建时间", prop: "createdAt", minWidth: 150 },
  {
    label: "操作",
    prop: "operation",
    width: 140,
    fixed: "right",
    slot: "operation"
  }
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
    const res = await getImageTasks({
      page: page.value,
      pageSize: pageSize.value,
      id: searchModel.id,
      customerName: searchModel.customerName,
      generationStatus: searchModel.generationStatus || [],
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

/* ------------------------- 任务详情 ------------------------- */
const detailVisible = ref(false);
const detail = ref<ImageTaskDetail | null>(null);
const detailLoading = ref(false);

/** 生成图片预览：后端 images 为 C 端 /api/image-files 相对路径，B 端 token 无法直接内联，
 *  这里改写为 B 端 /admin/image-files 路由，经 http(携带 admin token) 取 blob 转 objectURL 展示 */
const detailImages = ref<Array<{ src: string; url: string }>>([]);

/** 释放已创建的 objectURL，避免内存泄漏 */
function revokeDetailImages() {
  detailImages.value.forEach(img => URL.revokeObjectURL(img.url));
  detailImages.value = [];
}

async function loadDetailImages(images: string[]) {
  revokeDetailImages();
  const list: Array<{ src: string; url: string }> = [];
  for (const src of images) {
    const adminUrl = src.replace(
      /^\/api\/image-files\//,
      "/admin/image-files/"
    );
    try {
      // responseType: "blob" 时响应拦截器直接返回 Blob；失败时返回 {code,data:null,message}
      const blob = await http.request<Blob>("get", adminUrl, {
        responseType: "blob"
      });
      if (blob instanceof Blob && blob.size > 0) {
        list.push({ src, url: URL.createObjectURL(blob) });
      }
    } catch {
      /* 单张加载失败忽略，仅展示可加载的图片 */
    }
  }
  detailImages.value = list;
}

async function openDetail(row: ImageTask) {
  detailVisible.value = true;
  detailLoading.value = true;
  detail.value = null;
  try {
    const res = await getImageTaskDetail(row.id);
    if (res.code === 200) {
      detail.value = res.data;
      await loadDetailImages(res.data.images ?? []);
    } else {
      ElMessage.error(res.message);
    }
  } finally {
    detailLoading.value = false;
  }
}

/* 弹窗关闭时释放 objectURL，避免累积 */
watch(detailVisible, v => {
  if (!v) revokeDetailImages();
});

/* ------------------------- 人工标记 ------------------------- */
const markVisible = ref(false);
const markFormRef = ref<FormInstance>();
const markForm = reactive({
  id: "",
  status: "SUCCEEDED" as "SUCCEEDED" | "FAILED",
  remark: ""
});
const markRules: FormRules = {
  status: [{ required: true, message: "请选择目标状态", trigger: "change" }],
  remark: [{ required: true, message: "请填写备注", trigger: "blur" }]
};
const MARK_STATUS_OPTIONS = [
  { label: "成功", value: "SUCCEEDED" },
  { label: "失败", value: "FAILED" }
];

function openMark(row: ImageTask) {
  Object.assign(markForm, { id: row.id, status: "SUCCEEDED", remark: "" });
  markVisible.value = true;
}

function submitMark() {
  markFormRef.value?.validate(async valid => {
    if (!valid) return;
    const res = await markImageTask(markForm.id, {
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
        title="图片任务列表"
        @change="onPageChange"
        @refresh="fetchData"
      >
        <template #quality="{ row }">
          {{ row.quality || "-" }}
        </template>
        <template #status="{ row }">
          <el-tag :type="IMAGE_STATUS_TAG[row.generationStatus]" size="small">
            {{ IMAGE_STATUS_LABEL[row.generationStatus] }}
          </el-tag>
        </template>
        <template #asset="{ row }">
          <el-tag :type="IMAGE_ASSET_STATUS_TAG[row.assetStatus]" size="small">
            {{ IMAGE_ASSET_STATUS_LABEL[row.assetStatus] }}
          </el-tag>
        </template>
        <template #operation="{ row }">
          <el-button link type="primary" @click="openDetail(row)"
            >详情</el-button
          >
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
    <el-dialog v-model="detailVisible" title="图片任务详情" width="680px">
      <div v-loading="detailLoading">
        <el-descriptions v-if="detail" :column="2" border size="small">
          <el-descriptions-item label="任务 ID">{{
            detail.id
          }}</el-descriptions-item>
          <el-descriptions-item label="客户">{{
            detail.customerName
          }}</el-descriptions-item>
          <el-descriptions-item label="模型">{{
            detail.modelDisplayName
          }}</el-descriptions-item>
          <el-descriptions-item label="模型标识">{{
            detail.modelKey || "-"
          }}</el-descriptions-item>
          <el-descriptions-item label="画幅">{{
            detail.aspectRatio || "-"
          }}</el-descriptions-item>
          <el-descriptions-item label="质量">{{
            detail.quality || "-"
          }}</el-descriptions-item>
          <el-descriptions-item label="数量">{{
            detail.count
          }}</el-descriptions-item>
          <el-descriptions-item label="进度"
            >{{ detail.progress }}%</el-descriptions-item
          >
          <el-descriptions-item label="生成状态">
            <el-tag
              :type="IMAGE_STATUS_TAG[detail.generationStatus]"
              size="small"
            >
              {{ IMAGE_STATUS_LABEL[detail.generationStatus] }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="资产状态">
            <el-tag
              :type="IMAGE_ASSET_STATUS_TAG[detail.assetStatus]"
              size="small"
            >
              {{ IMAGE_ASSET_STATUS_LABEL[detail.assetStatus] }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="积分单价"
            >{{ detail.price }} 积分</el-descriptions-item
          >
          <el-descriptions-item label="Provider">{{
            detail.provider || "-"
          }}</el-descriptions-item>
          <el-descriptions-item label="生命周期 Key">{{
            detail.lifecycleKey || "-"
          }}</el-descriptions-item>
          <el-descriptions-item label="创建时间">{{
            detail.createdAt
          }}</el-descriptions-item>
          <el-descriptions-item label="更新时间">{{
            detail.updatedAt
          }}</el-descriptions-item>
          <el-descriptions-item label="提示词" :span="2">{{
            detail.prompt
          }}</el-descriptions-item>
          <el-descriptions-item label="状态说明" :span="2">{{
            detail.content || "-"
          }}</el-descriptions-item>
          <el-descriptions-item v-if="detail.error" label="错误信息" :span="2">
            <span class="text-red-500!">{{ detail.error }}</span>
          </el-descriptions-item>
          <el-descriptions-item v-if="detail.remark" label="人工备注" :span="2">
            <span class="text-orange-500!">{{ detail.remark }}</span>
          </el-descriptions-item>
          <el-descriptions-item
            v-if="detail.referenceImages?.length"
            label="参考图数量"
            :span="2"
          >
            {{ detail.referenceImages.length }}
          </el-descriptions-item>
          <el-descriptions-item label="生成图片" :span="2">
            <div v-if="detailImages.length" class="flex flex-wrap gap-2!">
              <el-image
                v-for="(img, idx) in detailImages"
                :key="img.url"
                :src="img.url"
                :preview-src-list="detailImages.map(i => i.url)"
                :initial-index="idx"
                fit="cover"
                preview-teleported
                class="h-24! w-24! rounded! border! object-cover! cursor-zoom-in!"
              />
            </div>
            <span v-else>-</span>
          </el-descriptions-item>
        </el-descriptions>
      </div>
    </el-dialog>

    <!-- 人工标记 -->
    <el-dialog
      v-model="markVisible"
      title="人工标记图片任务状态"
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
