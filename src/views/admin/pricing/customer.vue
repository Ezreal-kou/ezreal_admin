<script setup lang="ts">
/**
 * 客户积分价格管理(选项卡布局):
 * Tab1 客户专属覆盖价 CRUD / Tab2 一键统一(二次确认)
 * 「系统默认价格表」已并入模型管理页(表格价格列 + 编辑弹窗价格区)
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
  batchSetCustomerPrices,
  createCustomerOverride,
  deleteCustomerOverride,
  getCustomerOverrides,
  updateCustomerOverride
} from "@/api/pricing";
import { getCustomerOptions } from "@/api/customers";
import { getModelOptions } from "@/api/models";
import { pointsToYuan, yuanToPoints } from "@/utils/points";
import type { CustomerPriceOverride } from "@/types/admin";
import type { BusinessSearchItem, DurationBucket } from "@/types/business";
import { DURATION_BUCKET_LABEL } from "@/types/business";

defineOptions({ name: "AdminPricingCustomer" });

const activeTab = ref("override");

const isSuperAdmin = computed(() =>
  useUserStoreHook().roles.includes("SUPER_ADMIN")
);

interface ModelOption {
  id: string;
  displayName: string;
  type: "video" | "image";
  pricingType?: "fixed" | "per_second";
}
const modelOptions = ref<ModelOption[]>([]);
/** 视频模型(按时长桶计费,override/搜索用) */
const videoModelOptions = computed(() =>
  modelOptions.value.filter(m => m.type !== "image")
);
const customerOptions = ref<Array<{ id: string; username: string }>>([]);

/* ------------------------- Tab1: 客户专属覆盖价格 ------------------------- */
const overrides = ref<CustomerPriceOverride[]>([]);
const loading = ref(false);
const total = ref(0);
const page = ref(1);
const pageSize = ref(10);

const searchItems: BusinessSearchItem[] = [
  {
    prop: "customerName",
    label: "客户名",
    type: "input",
    placeholder: "请输入客户名"
  },
  {
    prop: "modelId",
    label: "模型",
    type: "select",
    placeholder: "请选择模型"
  }
];

const searchModel = reactive<Record<string, any>>({});

const overrideColumns: TableColumnList = [
  { label: "ID", prop: "id", width: 90 },
  { label: "客户名", prop: "customerName", minWidth: 110 },
  { label: "模型", prop: "modelDisplayName", minWidth: 160 },
  { label: "时长桶", prop: "durationBucket", width: 110, slot: "bucket" },
  {
    label: "价格(元)",
    prop: "points",
    width: 110,
    align: "right",
    slot: "price"
  },
  { label: "生效时间", prop: "effectiveAt", minWidth: 160 },
  {
    label: "操作",
    prop: "operation",
    width: 140,
    fixed: "right",
    slot: "operation"
  }
];

async function fetchOverrides() {
  loading.value = true;
  try {
    const res = await getCustomerOverrides({
      page: page.value,
      pageSize: pageSize.value,
      customerName: searchModel.customerName,
      modelId: searchModel.modelId
    });
    overrides.value = res.data.list;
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
  fetchOverrides();
}

/** 重置:清空本页搜索条件(BusinessSearch 已自行重置表单 UI),刷新回第一页 */
function onReset() {
  Object.keys(searchModel).forEach(k => delete searchModel[k]);
  page.value = 1;
  fetchOverrides();
}

function onPageChange() {
  fetchOverrides();
}

async function onDeleteOverride(row: CustomerPriceOverride) {
  const confirmed = await ElMessageBox.confirm(
    `确认删除客户「${row.customerName}」对「${row.modelDisplayName}」的专属价格?`,
    "提示",
    { type: "warning" }
  ).catch(() => false);
  if (!confirmed) return;
  const res = await deleteCustomerOverride(row.id);
  if (res.code === 200) {
    ElMessage.success("删除成功");
    fetchOverrides();
  } else {
    ElMessage.error(res.message);
  }
}

/* ------------------------- 新增 / 编辑专属价格 ------------------------- */
const dialogVisible = ref(false);
const isEdit = ref(false);
const formRef = ref<FormInstance>();
const form = reactive({
  id: "",
  customerId: "",
  modelId: "",
  durationBucket: "SHORT" as DurationBucket,
  /** 价格(元);提交时换算为积分(1元=100积分) */
  pointsYuan: 0,
  effectiveAt: ""
});

function nowStr(): string {
  return new Date().toLocaleString("zh-CN", { hour12: false });
}

const formRules: FormRules = {
  customerId: [{ required: true, message: "请选择客户", trigger: "change" }],
  modelId: [{ required: true, message: "请选择模型", trigger: "change" }],
  durationBucket: [
    { required: true, message: "请选择时长桶", trigger: "change" }
  ],
  pointsYuan: [
    { required: true, message: "请输入价格", trigger: "blur" },
    {
      validator: (_r, v, cb) => {
        if (v === undefined || v === null || v === "") return cb();
        if (Number(v) < 0.01) return cb(new Error("价格需 ≥ 0.01 元"));
        return cb();
      },
      trigger: "blur"
    }
  ]
};

function openAdd() {
  isEdit.value = false;
  Object.assign(form, {
    id: "",
    customerId: "",
    modelId: "",
    durationBucket: "SHORT",
    pointsYuan: 0,
    effectiveAt: nowStr()
  });
  dialogVisible.value = true;
}

function openEdit(row: CustomerPriceOverride) {
  isEdit.value = true;
  Object.assign(form, {
    id: row.id,
    customerId: row.customerId,
    modelId: row.modelId,
    durationBucket: row.durationBucket,
    pointsYuan: pointsToYuan(row.points),
    effectiveAt: row.effectiveAt
  });
  dialogVisible.value = true;
}

function submitForm() {
  formRef.value?.validate(async valid => {
    if (!valid) return;
    const points = yuanToPoints(form.pointsYuan);
    const res = isEdit.value
      ? await updateCustomerOverride(form.id, points)
      : await createCustomerOverride({
          customerId: form.customerId,
          modelId: form.modelId,
          durationBucket: form.durationBucket,
          points
        });
    if (res.code === 200) {
      ElMessage.success(isEdit.value ? "修改成功" : "新增成功");
      dialogVisible.value = false;
      fetchOverrides();
    } else {
      ElMessage.error(res.message);
    }
  });
}

/* ------------------------- Tab2: 一键统一模型价格(按计费模式,元化) ------------------------- */
const batchFormRef = ref<FormInstance>();
const batchForm = reactive({
  modelId: "",
  shortYuan: 0,
  longYuan: 0,
  perSecondYuan: 0
});
/** 当前目标是否为图像模型(单张计费,仅填单张价) */
const isImageModel = computed(
  () =>
    modelOptions.value.find(m => m.id === batchForm.modelId)?.type === "image"
);
/** 当前目标模型计费模式(图像恒 fixed;per_second 只填每秒价格) */
const isPerSecondModel = computed(() => {
  const m = modelOptions.value.find(m => m.id === batchForm.modelId);
  return m?.type !== "image" && m?.pricingType === "per_second";
});
const batchRules: FormRules = {
  modelId: [{ required: true, message: "请选择目标模型", trigger: "change" }],
  shortYuan: [
    {
      validator: (_r, v, cb) => {
        if (isPerSecondModel.value) return cb();
        if (v === undefined || v === null || v === "")
          return cb(
            new Error(
              isImageModel.value ? "请输入单张价格" : "请输入 SHORT 价格"
            )
          );
        if (Number(v) < 0.01) return cb(new Error("价格需 ≥ 0.01 元"));
        return cb();
      },
      trigger: "blur"
    }
  ],
  longYuan: [
    {
      validator: (_r, v, cb) => {
        if (isImageModel.value || isPerSecondModel.value) return cb();
        if (v === undefined || v === null || v === "")
          return cb(new Error("请输入 LONG 价格"));
        if (Number(v) < 0.01) return cb(new Error("价格需 ≥ 0.01 元"));
        return cb();
      },
      trigger: "blur"
    }
  ],
  perSecondYuan: [
    {
      validator: (_r, v, cb) => {
        if (!isPerSecondModel.value) return cb();
        if (v === undefined || v === null || v === "")
          return cb(new Error("请输入每秒价格"));
        if (Number(v) < 0.01) return cb(new Error("价格需 ≥ 0.01 元"));
        return cb();
      },
      trigger: "blur"
    }
  ]
};

function resetBatch() {
  Object.assign(batchForm, {
    modelId: "",
    shortYuan: 0,
    longYuan: 0,
    perSecondYuan: 0
  });
}

async function submitBatch() {
  batchFormRef.value?.validate(async valid => {
    if (!valid) return;
    const targetName =
      modelOptions.value.find(m => m.id === batchForm.modelId)?.displayName ??
      batchForm.modelId;
    let msg: string;
    let payload: {
      modelId: string;
      shortPoints?: number;
      longPoints?: number;
      pricePerSecondPoints?: number;
    };
    if (isPerSecondModel.value) {
      msg = `确认将「${targetName}」的每秒价格统一为 ${Number(batchForm.perSecondYuan).toFixed(2)} 元/秒?\n仅影响新任务,历史任务不变。`;
      payload = {
        modelId: batchForm.modelId,
        pricePerSecondPoints: yuanToPoints(batchForm.perSecondYuan)
      };
    } else if (isImageModel.value) {
      msg = `确认将「${targetName}」的单张价格统一为 ${Number(batchForm.shortYuan).toFixed(2)} 元?\n仅影响新任务,历史任务不变。`;
      payload = {
        modelId: batchForm.modelId,
        shortPoints: yuanToPoints(batchForm.shortYuan),
        longPoints: 0
      };
    } else {
      msg = `确认将「${targetName}」的价格统一为 短视频 ${Number(batchForm.shortYuan).toFixed(2)} 元 / 长视频 ${Number(batchForm.longYuan).toFixed(2)} 元?\n仅影响新任务,历史任务不变。`;
      payload = {
        modelId: batchForm.modelId,
        shortPoints: yuanToPoints(batchForm.shortYuan),
        longPoints: yuanToPoints(batchForm.longYuan)
      };
    }
    const confirmed = await ElMessageBox.confirm(msg, "二次确认", {
      type: "warning",
      confirmButtonText: "确认统一"
    }).catch(() => false);
    if (!confirmed) return;
    const res = await batchSetCustomerPrices(payload);
    if (res.code === 200) {
      ElMessage.success(`已更新模型价格,仅影响新任务`);
    } else {
      ElMessage.error(res.message);
    }
  });
}

/* ------------------------- 初始化 ------------------------- */
fetchOverrides();
getModelOptions().then(res => {
  modelOptions.value = res.data;
  const item = searchItems.find(i => i.prop === "modelId");
  if (item)
    item.options = res.data
      .filter(m => m.type !== "image")
      .map(m => ({ label: m.displayName, value: m.id }));
});
getCustomerOptions().then(res => (customerOptions.value = res.data));
</script>

<template>
  <div>
    <el-card shadow="never">
      <el-tabs v-model="activeTab">
        <!-- Tab1 客户专属覆盖价格 -->
        <el-tab-pane label="客户专属覆盖价格" name="override">
          <BusinessSearch
            :search-items="searchItems"
            @search="onSearch"
            @reset="onReset"
          />
          <BusinessTable
            v-model:page="page"
            v-model:page-size="pageSize"
            :data="overrides"
            :columns="overrideColumns"
            :total="total"
            :loading="loading"
            title=""
            @change="onPageChange"
            @refresh="fetchOverrides"
          >
            <template #buttons>
              <el-button
                v-permission="'pricing:customer:create'"
                type="primary"
                @click="openAdd"
              >
                <el-icon class="mr-1!"
                  ><IconifyIconOnline icon="ep:plus" /></el-icon
                >新增专属价格
              </el-button>
            </template>

            <template #bucket="{ row }">
              <el-tag
                :type="row.durationBucket === 'SHORT' ? 'primary' : 'warning'"
                size="small"
              >
                {{ DURATION_BUCKET_LABEL[row.durationBucket] }}
              </el-tag>
            </template>
            <template #price="{ row }">
              <span>{{ pointsToYuan(row.points).toFixed(2) }} 元</span>
            </template>
            <template #operation="{ row }">
              <el-button
                v-permission="'pricing:customer:edit'"
                link
                type="primary"
                @click="openEdit(row)"
                >编辑</el-button
              >
              <el-button
                link
                type="danger"
                :disabled="!isSuperAdmin"
                @click="onDeleteOverride(row)"
                >删除</el-button
              >
            </template>
          </BusinessTable>
        </el-tab-pane>

        <!-- Tab2 一键统一 -->
        <el-tab-pane label="一键统一模型价格" name="unify">
          <el-alert
            title="将目标模型的价格统一为指定值,只影响新任务,历史任务不变。计费模式按模型自身:固定积分模型填短视频/长视频价,按秒积分模型填每秒价格,图像模型只填单张价。该操作会覆盖模型价格,请谨慎执行。"
            type="warning"
            show-icon
            class="mb-4!"
          />
          <el-form
            ref="batchFormRef"
            :model="batchForm"
            :rules="batchRules"
            label-width="110px"
            class="max-w-xl!"
          >
            <el-form-item label="目标模型" prop="modelId">
              <el-select
                v-model="batchForm.modelId"
                placeholder="请选择模型"
                style="width: 100%"
              >
                <el-option
                  v-for="m in modelOptions"
                  :key="m.id"
                  :label="m.displayName"
                  :value="m.id"
                />
              </el-select>
            </el-form-item>
            <template v-if="isPerSecondModel">
              <el-form-item label="每秒价格" prop="perSecondYuan">
                <el-input-number
                  v-model="batchForm.perSecondYuan"
                  :min="0.01"
                  :precision="2"
                  :step="0.01"
                />
                <span class="ml-2! text-gray-400! text-sm!"
                  >元/秒(费用 = 秒数 × 单价)</span
                >
              </el-form-item>
            </template>
            <template v-else>
              <el-form-item
                :label="isImageModel ? '单张价格' : '短视频价格'"
                prop="shortYuan"
              >
                <el-input-number
                  v-model="batchForm.shortYuan"
                  :min="0.01"
                  :precision="2"
                  :step="0.01"
                />
                <span v-if="isImageModel" class="ml-2! text-gray-400! text-sm!"
                  >元/张</span
                >
                <span v-else class="ml-2! text-gray-400! text-sm!"
                  >元(时长 &lt; 分界秒)</span
                >
              </el-form-item>
              <el-form-item
                v-if="!isImageModel"
                label="长视频价格"
                prop="longYuan"
              >
                <el-input-number
                  v-model="batchForm.longYuan"
                  :min="0.01"
                  :precision="2"
                  :step="0.01"
                />
                <span class="ml-2! text-gray-400! text-sm!"
                  >元(时长 ≥ 分界秒)</span
                >
              </el-form-item>
            </template>
            <el-form-item>
              <el-button
                type="warning"
                :disabled="!isSuperAdmin"
                @click="submitBatch"
                >确认统一</el-button
              >
              <el-button @click="resetBatch">重置</el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>
      </el-tabs>
    </el-card>

    <!-- 新增 / 编辑专属价格 -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑专属价格' : '新增专属价格'"
      width="480px"
      destroy-on-close
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="formRules"
        label-width="90px"
      >
        <el-form-item label="客户" prop="customerId">
          <el-select
            v-model="form.customerId"
            placeholder="请选择客户"
            :disabled="isEdit"
            style="width: 100%"
          >
            <el-option
              v-for="c in customerOptions"
              :key="c.id"
              :label="c.username"
              :value="c.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="模型" prop="modelId">
          <!-- 仅视频模型(图像模型无时长桶,不进覆盖价) -->
          <el-select
            v-model="form.modelId"
            placeholder="请选择模型"
            :disabled="isEdit"
            style="width: 100%"
          >
            <el-option
              v-for="m in videoModelOptions"
              :key="m.id"
              :label="m.displayName"
              :value="m.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="时长桶" prop="durationBucket">
          <el-radio-group v-model="form.durationBucket" :disabled="isEdit">
            <el-radio value="SHORT">短视频</el-radio>
            <el-radio value="LONG">长视频</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="价格(元)" prop="pointsYuan">
          <el-input-number
            v-model="form.pointsYuan"
            :min="0.01"
            :precision="2"
            :step="0.01"
          />
        </el-form-item>
        <el-form-item label="生效时间">
          <el-input :model-value="form.effectiveAt" disabled />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitForm">{{
          isEdit ? "保存" : "新增"
        }}</el-button>
      </template>
    </el-dialog>
  </div>
</template>
