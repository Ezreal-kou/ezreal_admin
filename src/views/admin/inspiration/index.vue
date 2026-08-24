<script setup lang="ts">
/**
 * 灵感社区审核管理面板:C 端申请审核 + 已通过内容管理
 * - 四个 tab:待审核(pending,默认)/ 已通过(approved)/ 已拒绝(rejected)/ 全部(all)
 * - 搜索:内容类型 / 关键词(提示词或作者名)/ 申请时间范围
 * - 操作:待审核 通过(可选精选)/拒绝(填原因);已通过 精选切换/取消推荐;已拒绝 删除记录;全部 详情
 * - 权限:通过/拒绝/取消推荐/删除 = inspiration:review,精选 = inspiration:feature
 *   (SUPER_ADMIN 通配 *:*:* 自动放行,STAFF 仅查看)
 * - 图片预览:B 端 /admin/image-files/<fileId> 经 http(admin token) 取 blob 转 objectURL,
 *   兼容待审核/已拒绝(公开流是 approved allowlist,不可用于未通过内容);视频无 admin 端点且无封面 → 占位
 */
import { computed, onBeforeUnmount, reactive, ref, watch } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { hasPerms } from "@/utils/auth";
import { http } from "@/utils/http";
import {
  approveInspiration,
  getInspirationApplications,
  rejectInspiration,
  removeInspiration,
  setInspirationFeatured
} from "@/api/inspiration";
import type { InspirationItem, InspirationStatus } from "@/types/inspiration";
import type { BusinessSearchItem } from "@/types/business";

defineOptions({ name: "AdminInspiration" });

const canReview = computed(() => hasPerms("inspiration:review"));
const canFeature = computed(() => hasPerms("inspiration:feature"));

function statusLabel(s: InspirationStatus) {
  return (
    (
      { pending: "待审核", approved: "已通过", rejected: "已拒绝" } as Record<
        string,
        string
      >
    )[s] || s
  );
}
function statusTagType(s: InspirationStatus) {
  return s === "approved" ? "success" : s === "rejected" ? "danger" : "warning";
}

/* ------------------------- 列表 + tab ------------------------- */
const tabs = [
  { name: "pending", label: "待审核" },
  { name: "approved", label: "已通过" },
  { name: "rejected", label: "已拒绝" },
  { name: "all", label: "全部" }
] as const;
const activeTab = ref<"pending" | "approved" | "rejected" | "all">("pending");

const dataList = ref<InspirationItem[]>([]);
const loading = ref(false);
const total = ref(0);
const page = ref(1);
const pageSize = ref(10);

const searchItems: BusinessSearchItem[] = [
  {
    prop: "sourceType",
    label: "内容类型",
    type: "select",
    placeholder: "全部",
    options: [
      { label: "图片", value: "image" },
      { label: "视频", value: "video" }
    ]
  },
  {
    prop: "keyword",
    label: "关键词",
    type: "input",
    placeholder: "提示词或作者名"
  },
  { prop: "createdAtRange", label: "申请时间", type: "date-range" }
];

const searchModel = reactive<Record<string, any>>({});

const columns: TableColumnList = [
  { label: "预览", prop: "preview", width: 84, slot: "preview" },
  { label: "类型", prop: "sourceType", width: 70, slot: "type" },
  { label: "申请人", prop: "authorName", minWidth: 110, slot: "author" },
  { label: "提示词", prop: "prompt", minWidth: 200, slot: "prompt" },
  { label: "模型", prop: "modelDisplayName", minWidth: 130, slot: "model" },
  { label: "比例", prop: "aspectRatio", width: 80, slot: "aspectRatio" },
  { label: "申请时间", prop: "createdAt", minWidth: 150 },
  { label: "精选", prop: "isFeatured", width: 64, slot: "featured" },
  {
    label: "操作",
    prop: "operation",
    width: 190,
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
    const res = await getInspirationApplications({
      page: page.value,
      pageSize: pageSize.value,
      status: activeTab.value,
      sourceType: searchModel.sourceType || undefined,
      keyword: searchModel.keyword || undefined,
      createdAtRange: createdAtRange || undefined
    });
    dataList.value = res.data.list;
    total.value = res.data.total;
  } finally {
    loading.value = false;
  }
}

function onTabChange() {
  page.value = 1;
  fetchData();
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

/* ------------------------- 图片预览(blob objectURL) ------------------------- */
const previewUrls = ref<Record<string, string>>({});

function revokePreviewUrls() {
  Object.values(previewUrls.value).forEach(u => URL.revokeObjectURL(u));
  previewUrls.value = {};
}

/** 从 /api/image-files/<fileId> 提取 fileId;data:/http(s) 直传返回 null(直接当 src 用) */
function imageFileId(src: string): string | null {
  const m = String(src).match(
    /^\/api\/image-files\/([0-9a-fA-F]{24}(?:-\d+)?)$/
  );
  return m ? m[1] : null;
}

async function loadPreview(row: InspirationItem) {
  if (previewUrls.value[row.id]) return;
  const first = row.images?.[0];
  if (!first) return;
  const fileId = imageFileId(first);
  if (!fileId) {
    previewUrls.value[row.id] = first;
    return;
  }
  try {
    // responseType: "blob" 时响应拦截器直接返回 Blob;失败时返回 {code,data:null,message}
    const blob = await http.request<Blob>(
      "get",
      `/admin/image-files/${fileId}`,
      {
        responseType: "blob"
      }
    );
    if (blob instanceof Blob && blob.size > 0) {
      previewUrls.value[row.id] = URL.createObjectURL(blob);
    }
  } catch {
    /* 单张加载失败忽略,仅展示可加载的图片 */
  }
}

watch(dataList, rows => {
  revokePreviewUrls();
  rows.filter(r => r.sourceType === "image").forEach(loadPreview);
});

/* ------------------------- 操作 ------------------------- */
async function onToggleFeatured(row: InspirationItem) {
  const next = !row.isFeatured;
  const res = await setInspirationFeatured(row.id, next);
  if (res.code === 200) {
    ElMessage.success(next ? "已精选" : "已取消精选");
    fetchData();
  } else {
    ElMessage.error(res.message);
  }
}

async function onRemove(row: InspirationItem, label: string) {
  const confirmed = await ElMessageBox.confirm(
    row.status === "approved"
      ? `确认取消推荐「${row.modelDisplayName || row.id}」?取消后该内容将从灵感社区移除。`
      : `确认删除「${row.modelDisplayName || row.id}」的申请记录?删除后不可恢复。`,
    "二次确认",
    { type: "warning", confirmButtonText: `确认${label}` }
  ).catch(() => false);
  if (!confirmed) return;
  const res = await removeInspiration(row.id);
  if (res.code === 200) {
    ElMessage.success(`已${label}`);
    fetchData();
  } else {
    ElMessage.error(res.message);
  }
}

/* ------------------------- 通过/拒绝 弹窗 ------------------------- */
const approveVisible = ref(false);
const approveTarget = ref<InspirationItem | null>(null);
const approveFeatured = ref(false);

function openApprove(row: InspirationItem) {
  approveTarget.value = row;
  approveFeatured.value = false;
  approveVisible.value = true;
}

async function onApprove() {
  if (!approveTarget.value) return;
  const res = await approveInspiration(
    approveTarget.value.id,
    approveFeatured.value
  );
  if (res.code === 200) {
    ElMessage.success("已通过" + (approveFeatured.value ? "，并已精选" : ""));
    approveVisible.value = false;
    fetchData();
  } else {
    ElMessage.error(res.message);
  }
}

const rejectVisible = ref(false);
const rejectTarget = ref<InspirationItem | null>(null);
const rejectReason = ref("");

function openReject(row: InspirationItem) {
  rejectTarget.value = row;
  rejectReason.value = "";
  rejectVisible.value = true;
}

async function onReject() {
  if (!rejectTarget.value) return;
  const res = await rejectInspiration(
    rejectTarget.value.id,
    rejectReason.value.trim() || undefined
  );
  if (res.code === 200) {
    ElMessage.success("已拒绝");
    rejectVisible.value = false;
    fetchData();
  } else {
    ElMessage.error(res.message);
  }
}

/* ------------------------- 详情弹窗 ------------------------- */
const detailVisible = ref(false);
const detail = ref<InspirationItem | null>(null);
const detailImages = ref<Array<{ src: string; url: string }>>([]);

function revokeDetailImages() {
  detailImages.value.forEach(img => URL.revokeObjectURL(img.url));
  detailImages.value = [];
}

async function loadDetailImages(images: string[]) {
  revokeDetailImages();
  const list: Array<{ src: string; url: string }> = [];
  for (const src of images) {
    const fileId = imageFileId(src);
    if (!fileId) {
      list.push({ src, url: src }); // data:/http(s) 直传
      continue;
    }
    try {
      const blob = await http.request<Blob>(
        "get",
        `/admin/image-files/${fileId}`,
        {
          responseType: "blob"
        }
      );
      if (blob instanceof Blob && blob.size > 0) {
        list.push({ src, url: URL.createObjectURL(blob) });
      }
    } catch {
      /* 单张失败忽略 */
    }
  }
  detailImages.value = list;
}

async function openDetail(row: InspirationItem) {
  detail.value = row;
  detailVisible.value = true;
  await loadDetailImages(row.images || []);
}

function closeDetail() {
  detailVisible.value = false;
  revokeDetailImages();
}

onBeforeUnmount(() => {
  revokePreviewUrls();
  revokeDetailImages();
});

fetchData();
</script>

<template>
  <div>
    <el-card shadow="never" class="mb-[10px]">
      <el-tabs v-model="activeTab" @tab-change="onTabChange">
        <el-tab-pane
          v-for="t in tabs"
          :key="t.name"
          :label="t.label"
          :name="t.name"
        />
      </el-tabs>
    </el-card>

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
        title="灵感社区审核"
        @change="onPageChange"
        @refresh="fetchData"
      >
        <template #preview="{ row }">
          <el-image
            v-if="row.sourceType === 'image' && previewUrls[row.id]"
            :src="previewUrls[row.id]"
            :preview-src-list="previewUrls[row.id] ? [previewUrls[row.id]] : []"
            preview-teleported
            fit="cover"
            style="width: 56px; height: 56px; border-radius: 4px"
          />
          <div
            v-else
            class="flex items-center justify-center"
            style="
              width: 56px;
              height: 56px;
              border-radius: 4px;
              background: var(--el-fill-color-light);
            "
          >
            <el-icon
              v-if="row.sourceType === 'video'"
              size="24"
              color="#909399"
            >
              <IconifyIconOnline icon="ep:video-camera" />
            </el-icon>
            <el-icon v-else size="20" color="#c0c4cc">
              <IconifyIconOnline icon="ep:picture" />
            </el-icon>
          </div>
        </template>
        <template #type="{ row }">
          <el-tag
            size="small"
            :type="row.sourceType === 'image' ? 'success' : 'info'"
            effect="light"
          >
            {{ row.sourceType === "image" ? "图片" : "视频" }}
          </el-tag>
        </template>
        <template #author="{ row }">
          <span>{{ row.authorName || "-" }}</span>
        </template>
        <template #prompt="{ row }">
          <el-tooltip
            :content="row.prompt || '-'"
            :show-after="200"
            placement="top"
          >
            <span
              class="inline-block align-middle cursor-default"
              style="
                max-width: 240px;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
              "
            >
              {{ row.prompt || "-" }}
            </span>
          </el-tooltip>
        </template>
        <template #model="{ row }">
          <span>{{ row.modelDisplayName || "-" }}</span>
        </template>
        <template #aspectRatio="{ row }">
          <span>{{ row.aspectRatio || "-" }}</span>
        </template>
        <template #featured="{ row }">
          <el-switch
            :model-value="row.isFeatured"
            :disabled="row.status !== 'approved' || !canFeature"
            inline-prompt
            @change="onToggleFeatured(row)"
          />
        </template>
        <template #operation="{ row }">
          <el-button
            v-if="row.status === 'pending' && canReview"
            link
            type="success"
            @click="openApprove(row)"
          >
            通过
          </el-button>
          <el-button
            v-if="row.status === 'pending' && canReview"
            link
            type="danger"
            @click="openReject(row)"
          >
            拒绝
          </el-button>
          <el-button
            v-if="row.status === 'approved' && canReview"
            link
            type="danger"
            @click="onRemove(row, '取消推荐')"
          >
            取消推荐
          </el-button>
          <el-button
            v-if="row.status === 'rejected' && canReview"
            link
            type="danger"
            @click="onRemove(row, '删除')"
          >
            删除记录
          </el-button>
          <el-button link type="primary" @click="openDetail(row)"
            >详情</el-button
          >
        </template>
      </BusinessTable>
    </el-card>

    <!-- 通过弹窗(可选同时精选) -->
    <el-dialog v-model="approveVisible" title="审核通过" width="420px">
      <p class="mb-[16px] text-[14px]">
        确认通过「{{
          approveTarget?.modelDisplayName || approveTarget?.id
        }}」的申请?
      </p>
      <div class="flex items-center gap-[8px] text-[14px]">
        <span>同时设为精选</span>
        <el-switch v-model="approveFeatured" />
      </div>
      <template #footer>
        <el-button @click="approveVisible = false">取消</el-button>
        <el-button type="primary" @click="onApprove">确认通过</el-button>
      </template>
    </el-dialog>

    <!-- 拒绝弹窗(可选原因) -->
    <el-dialog v-model="rejectVisible" title="拒绝申请" width="420px">
      <p class="mb-[8px] text-[14px]">
        拒绝「{{ rejectTarget?.modelDisplayName || rejectTarget?.id }}」的申请?
      </p>
      <el-input
        v-model="rejectReason"
        type="textarea"
        :rows="3"
        maxlength="200"
        show-word-limit
        placeholder="拒绝原因(可选)"
      />
      <template #footer>
        <el-button @click="rejectVisible = false">取消</el-button>
        <el-button type="danger" @click="onReject">确认拒绝</el-button>
      </template>
    </el-dialog>

    <!-- 详情弹窗 -->
    <el-dialog
      v-model="detailVisible"
      title="申请详情"
      width="680px"
      @closed="revokeDetailImages"
    >
      <el-descriptions v-if="detail" :column="2" border>
        <el-descriptions-item label="状态">
          <el-tag size="small" :type="statusTagType(detail.status)">{{
            statusLabel(detail.status)
          }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="内容类型">{{
          detail.sourceType === "image" ? "图片" : "视频"
        }}</el-descriptions-item>
        <el-descriptions-item label="申请人">{{
          detail.authorName || "-"
        }}</el-descriptions-item>
        <el-descriptions-item label="模型">{{
          detail.modelDisplayName || "-"
        }}</el-descriptions-item>
        <el-descriptions-item label="比例">{{
          detail.aspectRatio || "-"
        }}</el-descriptions-item>
        <el-descriptions-item label="申请时间">{{
          detail.createdAt
        }}</el-descriptions-item>
        <el-descriptions-item label="审核时间">{{
          detail.reviewedAt || "未审核"
        }}</el-descriptions-item>
        <el-descriptions-item
          v-if="detail.rejectReason"
          label="拒绝原因"
          :span="2"
          >{{ detail.rejectReason }}</el-descriptions-item
        >
        <el-descriptions-item label="提示词" :span="2">
          <span style="white-space: pre-wrap; word-break: break-all">{{
            detail.prompt || "-"
          }}</span>
        </el-descriptions-item>
        <el-descriptions-item label="内容预览" :span="2">
          <div class="flex flex-wrap gap-[10px]">
            <el-image
              v-for="img in detailImages"
              :key="img.src"
              :src="img.url"
              :preview-src-list="detailImages.map(i => i.url)"
              preview-teleported
              fit="cover"
              style="width: 120px; height: 120px; border-radius: 6px"
            />
            <video
              v-if="
                detail.sourceType === 'video' &&
                detail.status === 'approved' &&
                detail.videoUrl
              "
              :src="detail.videoUrl"
              controls
              style="width: 100%; max-height: 320px; border-radius: 6px"
            />
            <div
              v-else-if="detail.sourceType === 'video'"
              class="flex items-center justify-center"
              style="
                width: 100%;
                height: 120px;
                border-radius: 6px;
                background: var(--el-fill-color-light);
              "
            >
              <el-icon size="28" color="#909399"
                ><IconifyIconOnline icon="ep:video-camera"
              /></el-icon>
              <span class="ml-[6px] text-[13px] text-[#909399]">
                {{
                  detail.status === "approved" ? "无视频地址" : "仅通过后可预览"
                }}
              </span>
            </div>
            <span
              v-if="detail.sourceType === 'image' && !detailImages.length"
              class="text-[13px] text-[#909399]"
              >无图片</span
            >
          </div>
        </el-descriptions-item>
      </el-descriptions>
      <template #footer>
        <el-button @click="closeDetail">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>
