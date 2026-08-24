<script setup lang="ts">
/**
 * 模型管理(视频 + 图像):搜索 + 分页列表 + 新增/编辑/启用停用 + 设为默认 + 复制
 * 说明:视频模型 Provider 当前仅 59aiapi;modelCode 为文本输入且创建后不可修改;min/maxSeconds 不得超出 Provider 能力范围;
 *      图像模型(type=image)无秒数语义,配置画幅/质量档,敏感操作以 model:image-manage 门控(STAFF 只读)
 */
import { computed, reactive, ref } from "vue";
import {
  ElMessage,
  ElMessageBox,
  type FormInstance,
  type FormRules
} from "element-plus";
import { useUserStoreHook } from "@/store/modules/user";
import { hasPerms } from "@/utils/auth";
import {
  copyModel,
  createModel,
  getModels,
  getProviderOptions,
  setDefaultModel,
  toggleModelStatus,
  updateModel
} from "@/api/models";
import { getModelDefaultPrices } from "@/api/settings";
import { pointsToYuan, yuanToPoints } from "@/utils/points";
import type {
  ModelDefaultPrices,
  VideoModel,
  VideoProviderOption
} from "@/types/admin";
import type { BusinessSearchItem } from "@/types/business";
import DefaultPriceSetting from "./components/DefaultPriceSetting.vue";

defineOptions({ name: "AdminModels" });

const isSuperAdmin = computed(() =>
  useUserStoreHook().roles.includes("SUPER_ADMIN")
);
/** 图像模型敏感操作权限:SUPER_ADMIN 通配自动通过;STAFF 无该码,图像行编辑/复制/启停即只读 */
const hasImageManage = computed(() => hasPerms("model:image-manage"));

const aspectRatioOptions = ["16:9", "9:16", "1:1", "4:3", "3:4", "21:9"];
/** 图像模型画幅(11 种) */
const imageAspectRatioOptions = [
  "1:1",
  "16:9",
  "9:16",
  "4:3",
  "3:4",
  "3:2",
  "2:3",
  "2:1",
  "1:2",
  "7:4",
  "4:7"
];
/** 图像模型质量档 */
const qualityOptions = ["2K", "4K"];

/* ------------------------- 列表 ------------------------- */
const dataList = ref<VideoModel[]>([]);
const loading = ref(false);
const total = ref(0);
const page = ref(1);
const pageSize = ref(10);

/* ------------------------- 全局默认价格(新建模型预填) ------------------------- */
/** 内置默认值(与后端 MODEL_DEFAULT_PRICES 一致,拉取失败时兜底) */
const modelDefaults = ref<ModelDefaultPrices>({
  imagePrice: 10,
  videoPricingType: "fixed",
  videoShortPrice: 50,
  videoLongPrice: 100,
  videoPerSecond: 5,
  thresholdSeconds: 40
});

async function loadDefaults() {
  try {
    const res = await getModelDefaultPrices();
    modelDefaults.value = res.data;
  } catch {
    // 默认设置拉取失败不阻断模型列表展示,沿用内置默认值
  }
}

const searchItems: BusinessSearchItem[] = [
  {
    prop: "displayName",
    label: "模型名称",
    type: "input",
    placeholder: "请输入显示名称"
  },
  {
    prop: "type",
    label: "类型",
    type: "select",
    placeholder: "全部类型",
    options: [
      { label: "视频模型", value: "video" },
      { label: "图像模型", value: "image" }
    ]
  },
  {
    prop: "isEnabled",
    label: "是否启用",
    type: "select",
    placeholder: "请选择状态",
    options: [
      { label: "启用", value: "true" },
      { label: "停用", value: "false" }
    ]
  }
];

const searchModel = reactive<Record<string, any>>({});

const columns: TableColumnList = [
  { label: "ID", prop: "id", width: 100 },
  { label: "类型", prop: "type", width: 90, slot: "type" },
  { label: "显示名称", prop: "displayName", minWidth: 150 },
  { label: "模型代码", prop: "modelCode", minWidth: 170 },
  { label: "Provider", prop: "provider", width: 100 },
  { label: "最低秒数", prop: "minSeconds", width: 90, align: "right" },
  { label: "最高秒数", prop: "maxSeconds", width: 90, align: "right" },
  {
    label: "Provider 能力",
    prop: "providerCapability",
    minWidth: 110,
    slot: "providerCap"
  },
  {
    label: "支持画幅",
    prop: "supportedAspectRatios",
    minWidth: 130,
    slot: "aspects"
  },
  { label: "质量档", prop: "supportedQuality", minWidth: 90, slot: "quality" },
  { label: "计费模式", prop: "pricingType", width: 100, slot: "pricingType" },
  { label: "价格", prop: "price", minWidth: 200, slot: "price" },
  { label: "输入方式", prop: "inputMode", minWidth: 120, slot: "inputMode" },
  { label: "默认", prop: "isDefault", width: 80, slot: "isDefault" },
  { label: "状态", prop: "isEnabled", width: 90, slot: "status" },
  {
    label: "操作",
    prop: "operation",
    width: 250,
    fixed: "right",
    slot: "operation"
  }
];

async function fetchData() {
  loading.value = true;
  try {
    const res = await getModels({
      page: page.value,
      pageSize: pageSize.value,
      displayName: searchModel.displayName,
      type: searchModel.type,
      isEnabled: searchModel.isEnabled
    });
    // 价格真源在模型文档:后端 GET /admin/models 已返回 pricingType/价格字段,直接展示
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

/* ------------------------- Provider / modelCode 联动 ------------------------- */
const providerOptions = ref<VideoProviderOption[]>([]);

/** 当前仅支持 59aiapi 一个 Provider */
const SUPPORTED_PROVIDERS = ["59aiapi"];

const providerList = computed(() => {
  const map = new Map<string, string>();
  providerOptions.value
    .filter(p => SUPPORTED_PROVIDERS.includes(p.provider))
    .forEach(p => map.set(p.provider, p.providerLabel));
  return Array.from(map.entries()).map(([value, label]) => ({ value, label }));
});

/** 聚合指定 Provider 的能力范围(全部模型代码的最小/最大值),未匹配时兜底 4~15 */
function providerCapability(provider: string) {
  const opts = providerOptions.value.filter(p => p.provider === provider);
  if (!opts.length) return { providerMinSeconds: 4, providerMaxSeconds: 15 };
  return {
    providerMinSeconds: Math.min(...opts.map(o => o.minSeconds)),
    providerMaxSeconds: Math.max(...opts.map(o => o.maxSeconds))
  };
}

/* ------------------------- 新增 / 编辑 共用表单 ------------------------- */
const dialogVisible = ref(false);
const isEdit = ref(false);
const formRef = ref<FormInstance>();
const form = reactive({
  id: "",
  /** 模型类型:创建后不可修改 */
  type: "video" as "video" | "image",
  displayName: "",
  provider: "",
  modelCode: "",
  minSeconds: 4,
  maxSeconds: 10,
  /** Provider 能力下限(选中 provider 后联动) */
  providerMinSeconds: 4,
  /** Provider 能力上限(选中 provider 后联动) */
  providerMaxSeconds: 15,
  supportedAspectRatios: [] as string[],
  /** 图像模型质量档(仅 type=image) */
  supportedQuality: [] as string[],
  /** 计费模式:fixed=固定积分按 SHORT/LONG 分档;per_second=按秒×单价(图像恒 fixed) */
  pricingType: "fixed" as "fixed" | "per_second",
  /** 图片单张 / 视频 SHORT 桶价格(元) */
  shortPriceYuan: undefined as number | undefined,
  /** 视频 LONG 桶价格(元,仅 fixed 模式) */
  longPriceYuan: undefined as number | undefined,
  /** 每秒价格(元,仅 per_second 模式) */
  pricePerSecondYuan: undefined as number | undefined,
  /** 长短视频分界秒数(默认 40,仅 fixed 模式) */
  thresholdSeconds: 40,
  /** 是否支持文生视频 */
  supportsTextInput: true,
  /** 是否支持图生视频(seedance2.0 等需开启) */
  supportsImageInput: false,
  /** 创建后是否设为默认(仅 SUPER_ADMIN 可勾选) */
  setDefault: false
});

const formRules: FormRules = {
  type: [{ required: true, message: "请选择模型类型", trigger: "change" }],
  displayName: [{ required: true, message: "请输入显示名称", trigger: "blur" }],
  provider: [{ required: true, message: "请填写 Provider", trigger: "blur" }],
  modelCode: [{ required: true, message: "请输入模型代码", trigger: "blur" }],
  minSeconds: [
    { required: true, message: "请输入最低秒数", trigger: "blur" },
    {
      validator: (_r, v, cb) => {
        if (v < form.providerMinSeconds)
          cb(new Error(`不能低于 Provider 下限 ${form.providerMinSeconds} 秒`));
        else cb();
      },
      trigger: "blur"
    }
  ],
  maxSeconds: [
    { required: true, message: "请输入最高秒数", trigger: "blur" },
    {
      validator: (_r, v, cb) => {
        if (v > form.providerMaxSeconds)
          cb(new Error(`不能超过 Provider 上限 ${form.providerMaxSeconds} 秒`));
        else if (v <= form.minSeconds) cb(new Error("最高秒数需大于最低秒数"));
        else cb();
      },
      trigger: "blur"
    }
  ],
  supportedAspectRatios: [
    {
      required: true,
      type: "array",
      message: "请至少选择一个画幅",
      trigger: "change"
    }
  ],
  supportedQuality: [
    {
      validator: (_r, v, cb) => {
        if (form.type === "image" && (!v || !v.length))
          cb(new Error("请至少选择一个质量档"));
        else cb();
      },
      trigger: "change"
    }
  ],
  pricingType: [
    { required: true, message: "请选择计费模式", trigger: "change" }
  ],
  // 价格(元):按类型/计费模式必填(图片单张 / 视频 fixed 短长桶 / 视频 per_second 每秒)
  shortPriceYuan: [
    {
      validator: (_r, v, cb) => {
        const need =
          form.type === "image" ||
          (form.type === "video" && form.pricingType === "fixed");
        if (!need) return cb();
        if (v === undefined || v === null || v === "")
          return cb(
            new Error(
              form.type === "image" ? "请输入单张价格" : "请输入短视频价格"
            )
          );
        if (Number(v) < 0.01) return cb(new Error("价格需 ≥ 0.01 元"));
        return cb();
      },
      trigger: "blur"
    }
  ],
  longPriceYuan: [
    {
      validator: (_r, v, cb) => {
        if (form.type !== "video" || form.pricingType !== "fixed") return cb();
        if (v === undefined || v === null || v === "")
          return cb(new Error("请输入长视频价格"));
        if (Number(v) < 0.01) return cb(new Error("价格需 ≥ 0.01 元"));
        return cb();
      },
      trigger: "blur"
    }
  ],
  pricePerSecondYuan: [
    {
      validator: (_r, v, cb) => {
        if (form.type !== "video" || form.pricingType !== "per_second")
          return cb();
        if (v === undefined || v === null || v === "")
          return cb(new Error("请输入每秒价格"));
        if (Number(v) < 0.01) return cb(new Error("价格需 ≥ 0.01 元"));
        return cb();
      },
      trigger: "blur"
    }
  ],
  thresholdSeconds: [
    {
      validator: (_r, v, cb) => {
        if (form.type !== "video" || form.pricingType !== "fixed") return cb();
        if (v === undefined || v === null)
          return cb(new Error("请输入分界秒数"));
        if (Number(v) < 1) return cb(new Error("分界秒数需 ≥ 1"));
        return cb();
      },
      trigger: "blur"
    }
  ]
};

function onProviderChange() {
  const cap = providerCapability(form.provider);
  form.providerMinSeconds = cap.providerMinSeconds;
  form.providerMaxSeconds = cap.providerMaxSeconds;
}

/** 类型切换(仅创建时):重置画幅/质量档,并按类型给默认 Provider 与默认价格(取自全局默认设置) */
function onTypeChange() {
  form.supportedAspectRatios = [];
  form.supportedQuality = [];
  const d = modelDefaults.value;
  if (form.type === "image") {
    form.provider = "fhl";
    form.supportsTextInput = false;
    form.supportsImageInput = false;
    // 图像固定单张价(元)
    form.pricingType = "fixed";
    form.shortPriceYuan = pointsToYuan(d.imagePrice);
    form.longPriceYuan = undefined;
    form.pricePerSecondYuan = undefined;
    form.thresholdSeconds = 40;
  } else {
    form.provider = "59aiapi";
    form.supportsTextInput = true;
    form.supportsImageInput = false;
    onProviderChange();
    applyVideoDefaultPrice();
  }
}

/** 视频默认价格按全局设置(计费模式 + 对应价格)预填 */
function applyVideoDefaultPrice() {
  const d = modelDefaults.value;
  const isPerSec = d.videoPricingType === "per_second";
  form.pricingType = d.videoPricingType;
  form.shortPriceYuan = isPerSec ? undefined : pointsToYuan(d.videoShortPrice);
  form.longPriceYuan = isPerSec ? undefined : pointsToYuan(d.videoLongPrice);
  form.pricePerSecondYuan = isPerSec
    ? pointsToYuan(d.videoPerSecond)
    : undefined;
  form.thresholdSeconds = d.thresholdSeconds;
}

/** 计费模式切换:清空另一模式的价格字段,按全局默认预填当前模式 */
function onPricingTypeChange() {
  const d = modelDefaults.value;
  if (form.pricingType === "per_second") {
    form.shortPriceYuan = undefined;
    form.longPriceYuan = undefined;
    form.pricePerSecondYuan = pointsToYuan(d.videoPerSecond);
  } else {
    form.shortPriceYuan = pointsToYuan(d.videoShortPrice);
    form.longPriceYuan = pointsToYuan(d.videoLongPrice);
    form.pricePerSecondYuan = undefined;
    form.thresholdSeconds = d.thresholdSeconds;
  }
}

function openAdd() {
  isEdit.value = false;
  const cap = providerCapability("59aiapi");
  Object.assign(form, {
    id: "",
    type: "video",
    displayName: "",
    provider: "59aiapi",
    modelCode: "",
    minSeconds: 4,
    maxSeconds: 10,
    providerMinSeconds: cap.providerMinSeconds,
    providerMaxSeconds: cap.providerMaxSeconds,
    supportedAspectRatios: [],
    supportedQuality: [],
    supportsTextInput: true,
    supportsImageInput: false,
    setDefault: false
  });
  // 视频默认价格按全局设置预填
  applyVideoDefaultPrice();
  dialogVisible.value = true;
}

function openEdit(row: VideoModel) {
  isEdit.value = true;
  const isImage = row.type === "image";
  // 后端 toDto 恒返回 pricingType(非 per_second 即 fixed),存量行兜底 fixed
  const pricingType = isImage ? "fixed" : (row.pricingType ?? "fixed");
  Object.assign(form, {
    id: row.id,
    type: isImage ? "image" : "video",
    displayName: row.displayName,
    provider: row.provider,
    modelCode: row.modelCode,
    minSeconds: row.minSeconds,
    maxSeconds: row.maxSeconds,
    providerMinSeconds: row.providerMinSeconds,
    providerMaxSeconds: row.providerMaxSeconds,
    supportedAspectRatios: [...row.supportedAspectRatios],
    supportedQuality: row.supportedQuality ? [...row.supportedQuality] : [],
    pricingType,
    // 价格字段按模式回填(元):fixed 用短/长桶,per_second 用每秒
    shortPriceYuan:
      isImage || pricingType === "fixed"
        ? pointsToYuan(row.shortPrice)
        : undefined,
    longPriceYuan:
      !isImage && pricingType === "fixed"
        ? pointsToYuan(row.longPrice)
        : undefined,
    pricePerSecondYuan:
      !isImage && pricingType === "per_second"
        ? pointsToYuan(row.pricePerSecond)
        : undefined,
    thresholdSeconds: row.thresholdSeconds ?? 40,
    supportsTextInput: row.supportsTextInput,
    supportsImageInput: row.supportsImageInput,
    setDefault: false
  });
  dialogVisible.value = true;
}

/** 按类型/计费模式构造价格字段(元 → 积分),供 create/update 提交 */
function buildPricingPayload(): Partial<
  Pick<
    VideoModel,
    | "pricingType"
    | "shortPrice"
    | "longPrice"
    | "pricePerSecond"
    | "thresholdSeconds"
  >
> {
  const {
    type,
    pricingType,
    shortPriceYuan,
    longPriceYuan,
    pricePerSecondYuan,
    thresholdSeconds
  } = form;
  if (type === "image") {
    // 图像:固定单张价
    return {
      pricingType: "fixed",
      shortPrice: yuanToPoints(shortPriceYuan),
      longPrice: 0,
      pricePerSecond: null,
      thresholdSeconds: 40
    };
  }
  if (pricingType === "per_second") {
    // 视频按秒:每秒价格(后端同步 pointsPerSecond 兼容存量按秒计费)
    return {
      pricingType: "per_second",
      shortPrice: null,
      longPrice: null,
      pricePerSecond: yuanToPoints(pricePerSecondYuan),
      thresholdSeconds
    };
  }
  // 视频固定:SHORT/LONG 分档桶价
  return {
    pricingType: "fixed",
    shortPrice: yuanToPoints(shortPriceYuan),
    longPrice: yuanToPoints(longPriceYuan),
    pricePerSecond: null,
    thresholdSeconds
  };
}

function submitForm() {
  formRef.value?.validate(async valid => {
    if (!valid) return;
    const {
      id,
      type,
      displayName,
      provider,
      modelCode,
      minSeconds,
      maxSeconds,
      supportedAspectRatios,
      supportedQuality,
      supportsTextInput,
      supportsImageInput,
      setDefault
    } = form;
    const pricing = buildPricingPayload();
    if (isEdit.value) {
      const res = await updateModel(id, {
        displayName,
        maxSeconds,
        supportedAspectRatios,
        supportedQuality,
        supportsTextInput,
        supportsImageInput,
        ...pricing
      });
      if (res.code === 200) {
        ElMessage.success("修改成功");
        dialogVisible.value = false;
        fetchData();
      } else {
        ElMessage.error(res.message);
      }
    } else if (type === "image") {
      // 图像模型:无秒数语义,不发送秒数字段(后端落 0);单次固定生成 1 张
      const res = await createModel({
        type,
        displayName,
        provider,
        modelCode,
        supportedAspectRatios,
        supportedQuality,
        ...pricing
      });
      if (res.code === 200) {
        ElMessage.success("图像模型创建成功");
        if (setDefault && hasImageManage.value)
          await setDefaultModel(res.data.id);
        dialogVisible.value = false;
        fetchData();
      } else {
        ElMessage.error(res.message);
      }
    } else {
      const res = await createModel({
        type,
        displayName,
        provider,
        modelCode,
        minSeconds,
        maxSeconds,
        supportedAspectRatios,
        supportsTextInput,
        supportsImageInput,
        ...pricing
      });
      if (res.code === 200) {
        ElMessage.success("模型创建成功");
        if (setDefault && isSuperAdmin.value)
          await setDefaultModel(res.data.id);
        dialogVisible.value = false;
        fetchData();
      } else {
        ElMessage.error(res.message);
      }
    }
  });
}

/* ------------------------- 复制模型 ------------------------- */
const copyVisible = ref(false);
const copyFormRef = ref<FormInstance>();
const copyForm = reactive({ sourceId: "", sourceName: "", displayName: "" });
const copyRules: FormRules = {
  displayName: [
    { required: true, message: "请输入新显示名称", trigger: "blur" },
    { max: 50, message: "显示名称过长", trigger: "blur" }
  ]
};

function openCopy(row: VideoModel) {
  Object.assign(copyForm, {
    sourceId: row.id,
    sourceName: row.displayName,
    displayName: `${row.displayName}_copy`
  });
  copyVisible.value = true;
}

function submitCopy() {
  copyFormRef.value?.validate(async valid => {
    if (!valid) return;
    const res = await copyModel(copyForm.sourceId, copyForm.displayName.trim());
    if (res.code === 200) {
      ElMessage.success("模型复制成功");
      copyVisible.value = false;
      fetchData();
    } else {
      ElMessage.error(res.message);
    }
  });
}

/* ------------------------- 启用 / 停用 ------------------------- */
async function onToggleStatus(row: VideoModel) {
  const action = row.isEnabled ? "停用" : "启用";
  const confirmed = await ElMessageBox.confirm(
    `确认${action}模型「${row.displayName}」?`,
    "提示",
    { type: "warning" }
  ).catch(() => false);
  if (!confirmed) return;
  const res = await toggleModelStatus(row.id);
  if (res.code === 200) {
    ElMessage.success(`已${action}`);
    fetchData();
  } else {
    ElMessage.error(res.message);
  }
}

/* ------------------------- 设为默认 ------------------------- */
async function onSetDefault(row: VideoModel) {
  if (row.isDefault) return;
  const confirmed = await ElMessageBox.confirm(
    `确认将「${row.displayName}」设为默认模型?`,
    "提示",
    { type: "warning" }
  ).catch(() => false);
  if (!confirmed) return;
  const res = await setDefaultModel(row.id);
  if (res.code === 200) {
    ElMessage.success("已设为默认模型");
    fetchData();
  } else {
    ElMessage.error(res.message);
  }
}

/* ------------------------- 初始化 ------------------------- */
fetchData();
loadDefaults();
getProviderOptions().then(res => (providerOptions.value = res.data));
</script>

<template>
  <div>
    <BusinessSearch
      :search-items="searchItems"
      @search="onSearch"
      @reset="onReset"
    />

    <DefaultPriceSetting @saved="loadDefaults" />

    <el-card shadow="never">
      <BusinessTable
        v-model:page="page"
        v-model:page-size="pageSize"
        :data="dataList"
        :columns="columns"
        :total="total"
        :loading="loading"
        title="模型列表"
        @change="onPageChange"
        @refresh="fetchData"
      >
        <template #buttons>
          <el-button
            v-permission="'model:create'"
            type="primary"
            @click="openAdd"
          >
            <el-icon class="mr-1!"><IconifyIconOnline icon="ep:plus" /></el-icon
            >新增模型
          </el-button>
        </template>

        <template #type="{ row }">
          <el-tag
            :type="row.type === 'image' ? 'warning' : 'primary'"
            size="small"
          >
            {{ row.type === "image" ? "图像" : "视频" }}
          </el-tag>
        </template>
        <template #providerCap="{ row }">
          <span v-if="row.type === 'image'" class="text-gray-400!">-</span>
          <span v-else class="text-gray-600!"
            >{{ row.providerMinSeconds }} ~ {{ row.providerMaxSeconds }}s</span
          >
        </template>
        <template #aspects="{ row }">
          <el-tag
            v-for="a in row.supportedAspectRatios"
            :key="a"
            size="small"
            class="mr-1!"
            >{{ a }}</el-tag
          >
        </template>
        <template #quality="{ row }">
          <span
            v-if="!row.supportedQuality || !row.supportedQuality.length"
            class="text-gray-400!"
            >-</span
          >
          <el-tag
            v-for="q in row.supportedQuality"
            :key="q"
            type="info"
            size="small"
            class="mr-1!"
            >{{ q }}</el-tag
          >
        </template>
        <template #pricingType="{ row }">
          <el-tag
            v-if="row.type !== 'image' && row.pricingType === 'per_second'"
            type="warning"
            size="small"
            >每秒积分</el-tag
          >
          <el-tag v-else-if="row.type !== 'image'" size="small"
            >固定积分</el-tag
          >
          <span v-else class="text-gray-400!">-</span>
        </template>
        <template #price="{ row }">
          <template v-if="row.type === 'image'">
            <span v-if="row.shortPrice !== undefined && row.shortPrice !== null"
              >{{ pointsToYuan(row.shortPrice).toFixed(2) }} 元/张</span
            >
            <span v-else class="text-gray-400!">-</span>
          </template>
          <template v-else-if="row.pricingType === 'per_second'">
            <span
              v-if="
                row.pricePerSecond !== undefined && row.pricePerSecond !== null
              "
              >{{ pointsToYuan(row.pricePerSecond).toFixed(2) }} 元/秒</span
            >
            <span v-else class="text-gray-400!">-</span>
          </template>
          <template v-else>
            <span v-if="row.shortPrice !== undefined && row.shortPrice !== null"
              >短视频 {{ pointsToYuan(row.shortPrice).toFixed(2) }} 元</span
            >
            <span v-else class="text-gray-400!">-</span>
            <span class="mx-1! text-gray-400!">/</span>
            <span v-if="row.longPrice !== undefined && row.longPrice !== null"
              >长视频 {{ pointsToYuan(row.longPrice).toFixed(2) }} 元</span
            >
            <span v-else class="text-gray-400!">-</span>
          </template>
        </template>
        <template #inputMode="{ row }">
          <el-tag v-if="row.supportsTextInput" size="small" class="mr-1!"
            >文生</el-tag
          >
          <el-tag
            v-if="row.supportsImageInput"
            type="success"
            size="small"
            class="mr-1!"
            >图生</el-tag
          >
          <span
            v-if="!row.supportsTextInput && !row.supportsImageInput"
            class="text-gray-400!"
            >-</span
          >
        </template>
        <template #isDefault="{ row }">
          <el-tag v-if="row.isDefault" type="success" size="small">默认</el-tag>
          <span v-else class="text-gray-400!">-</span>
        </template>
        <template #status="{ row }">
          <el-tag :type="row.isEnabled ? 'success' : 'info'" size="small">
            {{ row.isEnabled ? "启用" : "停用" }}
          </el-tag>
        </template>
        <template #operation="{ row }">
          <!-- 图像行:敏感操作以 model:image-manage 门控(STAFF 只读) -->
          <template v-if="row.type === 'image'">
            <el-button
              v-permission="'model:image-manage'"
              link
              type="primary"
              @click="openEdit(row)"
              >编辑</el-button
            >
            <el-button
              v-permission="'model:image-manage'"
              link
              type="primary"
              @click="openCopy(row)"
              >复制</el-button
            >
            <el-button
              v-permission="'model:image-manage'"
              :disabled="row.isDefault"
              link
              type="warning"
              @click="onSetDefault(row)"
            >
              设为默认
            </el-button>
            <el-button
              v-permission="'model:image-manage'"
              link
              :type="row.isEnabled ? 'danger' : 'success'"
              @click="onToggleStatus(row)"
            >
              {{ row.isEnabled ? "停用" : "启用" }}
            </el-button>
          </template>
          <!-- 视频行:保持现有 model:create/edit/status 权限 -->
          <template v-else>
            <el-button
              v-permission="'model:edit'"
              link
              type="primary"
              @click="openEdit(row)"
              >编辑</el-button
            >
            <el-button
              v-permission="'model:create'"
              link
              type="primary"
              @click="openCopy(row)"
              >复制</el-button
            >
            <el-button
              :disabled="!isSuperAdmin || row.isDefault"
              link
              type="warning"
              @click="onSetDefault(row)"
            >
              设为默认
            </el-button>
            <el-button
              v-permission="'model:status'"
              link
              :type="row.isEnabled ? 'danger' : 'success'"
              @click="onToggleStatus(row)"
            >
              {{ row.isEnabled ? "停用" : "启用" }}
            </el-button>
          </template>
        </template>
      </BusinessTable>
    </el-card>

    <!-- 新增 / 编辑模型 -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑模型' : '新增模型'"
      width="560px"
      destroy-on-close
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="formRules"
        label-width="120px"
      >
        <el-form-item label="类型" prop="type">
          <!-- 创建后可切换;编辑时锁定(与 modelCode/provider 同理,创建后不可改) -->
          <el-select
            v-model="form.type"
            :disabled="isEdit"
            placeholder="请选择模型类型"
            style="width: 100%"
            @change="onTypeChange"
          >
            <el-option label="视频模型" value="video" />
            <el-option
              label="图像模型"
              value="image"
              :disabled="!hasImageManage"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="显示名称" prop="displayName">
          <el-input
            v-model="form.displayName"
            :placeholder="
              form.type === 'image' ? '如 FHL 图像生成' : '如 Seedance 2.0'
            "
          />
        </el-form-item>
        <el-form-item label="Provider" prop="provider">
          <!-- 创建视频:下拉(仅 59aiapi);创建图像:文本输入(默认 fhl);编辑:只读 -->
          <el-select
            v-if="!isEdit && form.type === 'video'"
            v-model="form.provider"
            placeholder="请选择 Provider"
            style="width: 100%"
            @change="onProviderChange"
          >
            <el-option
              v-for="p in providerList"
              :key="p.value"
              :label="p.label"
              :value="p.value"
            />
          </el-select>
          <el-input
            v-else-if="!isEdit"
            v-model="form.provider"
            placeholder="如 fhl"
          />
          <el-input v-else :model-value="form.provider" disabled />
        </el-form-item>
        <el-form-item label="模型代码" prop="modelCode">
          <el-input
            v-model="form.modelCode"
            :placeholder="
              form.type === 'image' ? '如 gpt-image-2' : '如 seedance2.0'
            "
            :disabled="isEdit"
          />
        </el-form-item>
        <template v-if="form.type === 'video'">
          <el-form-item label="最低秒数" prop="minSeconds">
            <el-input-number
              v-model="form.minSeconds"
              :min="form.providerMinSeconds"
              :max="form.maxSeconds"
            />
          </el-form-item>
          <el-form-item label="最高秒数" prop="maxSeconds">
            <el-input-number
              v-model="form.maxSeconds"
              :min="form.minSeconds"
              :max="form.providerMaxSeconds"
            />
            <span class="ml-2! text-gray-400! text-sm!">
              Provider 能力范围:{{ form.providerMinSeconds }} ~
              {{ form.providerMaxSeconds }} 秒
            </span>
          </el-form-item>
        </template>
        <!-- 计费模式 + 价格(元):图片固定单张 / 视频 fixed 短长桶 / 视频 per_second 每秒 -->
        <el-form-item
          v-if="form.type === 'video'"
          label="计费模式"
          prop="pricingType"
        >
          <el-radio-group
            v-model="form.pricingType"
            @change="onPricingTypeChange"
          >
            <el-radio value="fixed">固定积分</el-radio>
            <el-radio value="per_second">每秒积分</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item
          v-if="form.type === 'image'"
          label="单张价格"
          prop="shortPriceYuan"
        >
          <el-input-number
            v-model="form.shortPriceYuan"
            :min="0.01"
            :precision="2"
            :step="0.01"
          />
          <span class="ml-2! text-gray-400! text-sm!">图片固定单张价(元)</span>
        </el-form-item>
        <template v-else-if="form.pricingType === 'fixed'">
          <el-form-item label="短视频价格" prop="shortPriceYuan">
            <el-input-number
              v-model="form.shortPriceYuan"
              :min="0.01"
              :precision="2"
              :step="0.01"
            />
            <span class="ml-2! text-gray-400! text-sm!"
              >SHORT 桶价(元,时长 &lt; 分界秒)</span
            >
          </el-form-item>
          <el-form-item label="长视频价格" prop="longPriceYuan">
            <el-input-number
              v-model="form.longPriceYuan"
              :min="0.01"
              :precision="2"
              :step="0.01"
            />
            <span class="ml-2! text-gray-400! text-sm!"
              >LONG 桶价(元,时长 ≥ 分界秒)</span
            >
          </el-form-item>
          <el-form-item label="分界秒数" prop="thresholdSeconds">
            <el-input-number
              v-model="form.thresholdSeconds"
              :min="1"
              :precision="0"
            />
            <span class="ml-2! text-gray-400! text-sm!">秒</span>
          </el-form-item>
        </template>
        <el-form-item v-else label="每秒价格" prop="pricePerSecondYuan">
          <el-input-number
            v-model="form.pricePerSecondYuan"
            :min="0.01"
            :precision="2"
            :step="0.01"
          />
          <span class="ml-2! text-gray-400! text-sm!"
            >费用 = 秒数 × 每秒价格(元)</span
          >
        </el-form-item>
        <el-form-item label="支持画幅" prop="supportedAspectRatios">
          <el-checkbox-group v-model="form.supportedAspectRatios">
            <el-checkbox
              v-for="r in form.type === 'image'
                ? imageAspectRatioOptions
                : aspectRatioOptions"
              :key="r"
              :value="r"
              >{{ r }}</el-checkbox
            >
          </el-checkbox-group>
        </el-form-item>
        <el-form-item
          v-if="form.type === 'image'"
          label="质量档"
          prop="supportedQuality"
        >
          <el-checkbox-group v-model="form.supportedQuality">
            <el-checkbox v-for="q in qualityOptions" :key="q" :value="q">{{
              q
            }}</el-checkbox>
          </el-checkbox-group>
        </el-form-item>
        <el-form-item
          v-if="form.type === 'video'"
          label="支持方式"
          prop="supportsImageInput"
        >
          <el-switch
            v-model="form.supportsTextInput"
            active-text="文生视频"
            inactive-text="仅图生"
          />
          <el-switch
            v-model="form.supportsImageInput"
            class="ml-4!"
            active-text="图生视频"
            inactive-text="不支持图生"
          />
        </el-form-item>
        <el-form-item v-if="!isEdit" label="设为默认">
          <el-switch
            v-model="form.setDefault"
            :disabled="!isSuperAdmin"
            active-text="创建后设为默认"
            inactive-text="仅创建"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitForm">{{
          isEdit ? "保存" : "创建"
        }}</el-button>
      </template>
    </el-dialog>

    <!-- 复制模型 -->
    <el-dialog
      v-model="copyVisible"
      title="复制模型"
      width="460px"
      destroy-on-close
    >
      <el-alert
        :title="`基于「${copyForm.sourceName}」复制,Provider 与模型代码保持不变`"
        type="info"
        show-icon
        class="mb-4!"
      />
      <el-form
        ref="copyFormRef"
        :model="copyForm"
        :rules="copyRules"
        label-width="90px"
      >
        <el-form-item label="新显示名称" prop="displayName">
          <el-input v-model="copyForm.displayName" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="copyVisible = false">取消</el-button>
        <el-button type="primary" @click="submitCopy">确认复制</el-button>
      </template>
    </el-dialog>
  </div>
</template>
