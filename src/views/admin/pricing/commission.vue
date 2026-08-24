<script setup lang="ts">
/**
 * 分销佣金价格管理(选项卡布局):
 * Tab1 公开佣金规则 CRUD(短视频折扣列按百分比显示) / Tab2 一键统一分销佣金(二次确认)
 * 佣金单位为分(fen);短视频佣金 = longFen × (10000 - bps) / 10000
 * 视频模型按条计费(长/短视频),图像模型按张计费(每张佣金 = longCommissionFen,短折扣不适用)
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
  batchSetCommissionRules,
  createCommissionRule,
  deleteCommissionRule,
  getCommissionRules,
  updateCommissionRule
} from "@/api/pricing";
import { getDistributorOptions } from "@/api/customers";
import { getModelOptions } from "@/api/models";
import type { CommissionRule } from "@/types/admin";
import type { BusinessSearchItem } from "@/types/business";

defineOptions({ name: "AdminPricingCommission" });

const activeTab = ref("rules");

const isSuperAdmin = computed(() =>
  useUserStoreHook().roles.includes("SUPER_ADMIN")
);

const distributorOptions = ref<Array<{ id: string; username: string }>>([]);
const modelOptions = ref<
  Array<{ id: string; displayName: string; type?: "video" | "image" }>
>([]);

/** 是否为图像模型(按张计费:佣金=每张,无长短视频折扣) */
function isImageModel(m?: { type?: "video" | "image" }): boolean {
  return m?.type === "image";
}

/* ------------------------- Tab1: 公开佣金规则列表 ------------------------- */
const dataList = ref<CommissionRule[]>([]);
const loading = ref(false);
const total = ref(0);
const page = ref(1);
const pageSize = ref(10);

const searchItems: BusinessSearchItem[] = [
  {
    prop: "distributorName",
    label: "分销商",
    type: "input",
    placeholder: "请输入分销商名"
  },
  { prop: "modelId", label: "模型", type: "select", placeholder: "请选择模型" }
];

const searchModel = reactive<Record<string, any>>({});

const columns: TableColumnList = [
  { label: "ID", prop: "id", width: 90 },
  { label: "分销商", prop: "distributorName", minWidth: 110 },
  { label: "类型", prop: "kind", width: 80, slot: "kind" },
  { label: "模型", prop: "modelDisplayName", minWidth: 150 },
  {
    label: "佣金(分/条或张)",
    prop: "longCommissionFen",
    width: 150,
    align: "right"
  },
  {
    label: "短视频折扣",
    prop: "shortDiscountBps",
    width: 110,
    align: "right",
    slot: "discount"
  },
  {
    label: "短视频佣金(分)",
    prop: "shortFen",
    width: 130,
    align: "right",
    slot: "shortFen"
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

function shortFenOf(row: CommissionRule): number {
  return Math.round(
    (row.longCommissionFen * (10000 - row.shortDiscountBps)) / 10000
  );
}

async function fetchData() {
  loading.value = true;
  try {
    const res = await getCommissionRules({
      page: page.value,
      pageSize: pageSize.value,
      distributorName: searchModel.distributorName,
      modelId: searchModel.modelId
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

async function onDelete(row: CommissionRule) {
  const confirmed = await ElMessageBox.confirm(
    `确认删除「${row.distributorName}」对「${row.modelDisplayName}」的公开佣金规则?`,
    "提示",
    { type: "warning" }
  ).catch(() => false);
  if (!confirmed) return;
  const res = await deleteCommissionRule(row.id);
  if (res.code === 200) {
    ElMessage.success("删除成功");
    fetchData();
  } else {
    ElMessage.error(res.message);
  }
}

/* ------------------------- 新增 / 编辑 ------------------------- */
const dialogVisible = ref(false);
const isEdit = ref(false);
const formRef = ref<FormInstance>();
const form = reactive({
  id: "",
  distributorId: "",
  modelId: "",
  longCommissionFen: 0,
  shortDiscountBps: 0
});

const formRules: FormRules = {
  distributorId: [
    { required: true, message: "请选择分销商", trigger: "change" }
  ],
  modelId: [{ required: true, message: "请选择模型", trigger: "change" }],
  longCommissionFen: [
    { required: true, message: "请输入长视频佣金", trigger: "blur" }
  ],
  shortDiscountBps: [
    { required: true, message: "请输入短视频折扣", trigger: "blur" }
  ]
};

function openAdd() {
  isEdit.value = false;
  Object.assign(form, {
    id: "",
    distributorId: "",
    modelId: "",
    longCommissionFen: 0,
    shortDiscountBps: 0
  });
  dialogVisible.value = true;
}

function openEdit(row: CommissionRule) {
  isEdit.value = true;
  Object.assign(form, {
    id: row.id,
    distributorId: row.distributorId,
    modelId: row.modelId,
    longCommissionFen: row.longCommissionFen,
    shortDiscountBps: row.shortDiscountBps
  });
  dialogVisible.value = true;
}

/** 新增/编辑弹窗当前选中模型是否为图像(按张计费) */
const formIsImage = computed(() =>
  isImageModel(modelOptions.value.find(m => m.id === form.modelId))
);
/** 一键统一当前选中模型是否为图像 */
const batchIsImage = computed(() =>
  isImageModel(modelOptions.value.find(m => m.id === batchForm.modelId))
);

function submitForm() {
  formRef.value?.validate(async valid => {
    if (!valid) return;
    const { distributorId, modelId, longCommissionFen, shortDiscountBps } =
      form;
    const res = isEdit.value
      ? await updateCommissionRule(form.id, {
          longCommissionFen,
          shortDiscountBps
        })
      : await createCommissionRule({
          distributorId,
          modelId,
          longCommissionFen,
          // 图像模型无短折扣,统一存 0
          shortDiscountBps: formIsImage.value ? 0 : shortDiscountBps
        });
    if (res.code === 200) {
      ElMessage.success(isEdit.value ? "修改成功" : "新增成功");
      dialogVisible.value = false;
      fetchData();
    } else {
      ElMessage.error(res.message);
    }
  });
}

/* ------------------------- Tab2: 一键统一分销佣金 ------------------------- */
const batchFormRef = ref<FormInstance>();
const batchForm = reactive({
  modelId: "",
  longCommissionFen: 0,
  shortDiscountBps: 0
});
const batchRules: FormRules = {
  modelId: [{ required: true, message: "请选择目标模型", trigger: "change" }],
  longCommissionFen: [
    { required: true, message: "请输入长视频佣金", trigger: "blur" }
  ],
  shortDiscountBps: [
    { required: true, message: "请输入短视频折扣", trigger: "blur" }
  ]
};

function resetBatch() {
  Object.assign(batchForm, {
    modelId: "",
    longCommissionFen: 0,
    shortDiscountBps: 0
  });
}

async function submitBatch() {
  batchFormRef.value?.validate(async valid => {
    if (!valid) return;
    const m = modelOptions.value.find(m => m.id === batchForm.modelId);
    const feeText = batchIsImage.value
      ? `每张佣金=${batchForm.longCommissionFen} 分`
      : `长视频佣金=${batchForm.longCommissionFen} 分,短折扣=${batchForm.shortDiscountBps / 100}%`;
    const confirmed = await ElMessageBox.confirm(
      `确认为目标模型「${m?.displayName ?? batchForm.modelId}」的所有启用分销商统一公开佣金(${feeText})?\n私有比例保持不变,仅影响新任务。`,
      "二次确认",
      { type: "warning", confirmButtonText: "确认统一" }
    ).catch(() => false);
    if (!confirmed) return;
    const res = await batchSetCommissionRules({
      modelId: batchForm.modelId,
      longCommissionFen: Number(batchForm.longCommissionFen),
      // 图像模型无短折扣,统一存 0
      shortDiscountBps: batchIsImage.value
        ? 0
        : Number(batchForm.shortDiscountBps)
    });
    if (res.code === 200) {
      ElMessage.success(
        `已为 ${res.data.updated} 个启用分销商统一佣金,私有比例保持不变`
      );
      fetchData();
    } else {
      ElMessage.error(res.message);
    }
  });
}

/* ------------------------- 初始化 ------------------------- */
fetchData();
getModelOptions().then(res => {
  // 视频模型按条计费(长/短视频),图像模型按张计费(每张佣金=longCommissionFen,无短折扣)
  modelOptions.value = res.data;
  const item = searchItems.find(i => i.prop === "modelId");
  if (item)
    item.options = res.data.map(m => ({
      label: m.type === "image" ? `${m.displayName}(图)` : m.displayName,
      value: m.id
    }));
});
getDistributorOptions().then(res => (distributorOptions.value = res.data));
</script>

<template>
  <div>
    <el-card shadow="never">
      <el-tabs v-model="activeTab">
        <!-- Tab1 公开佣金规则 -->
        <el-tab-pane label="公开佣金规则" name="rules">
          <el-alert
            title="佣金单位为分(fen);视频按条计费(短视频佣金 = 长视频佣金 × (10000 - 短折扣bps) / 10000),图片按张计费(每张佣金=longCommissionFen);所有修改只影响新任务"
            type="info"
            show-icon
            class="mb-4!"
          />
          <BusinessSearch
            :search-items="searchItems"
            @search="onSearch"
            @reset="onReset"
          />
          <BusinessTable
            v-model:page="page"
            v-model:page-size="pageSize"
            :data="dataList"
            :columns="columns"
            :total="total"
            :loading="loading"
            title=""
            @change="onPageChange"
            @refresh="fetchData"
          >
            <template #buttons>
              <el-button
                v-permission="'commission:create'"
                type="primary"
                @click="openAdd"
              >
                <el-icon class="mr-1!"
                  ><IconifyIconOnline icon="ep:plus" /></el-icon
                >新增佣金规则
              </el-button>
            </template>

            <template #kind="{ row }">
              <el-tag
                size="small"
                :type="row.type === 'image' ? 'success' : 'info'"
                effect="light"
              >
                {{ row.type === "image" ? "图片" : "视频" }}
              </el-tag>
            </template>
            <template #discount="{ row }">
              <template v-if="row.type === 'image'">
                <span class="text-gray-400!">—</span>
              </template>
              <el-tag
                v-else
                size="small"
                :type="row.shortDiscountBps === 0 ? 'info' : 'warning'"
              >
                {{ row.shortDiscountBps / 100 }}%
              </el-tag>
            </template>
            <template #shortFen="{ row }">
              <span v-if="row.type === 'image'" class="text-gray-400!">—</span>
              <span v-else class="font-medium!">{{ shortFenOf(row) }}</span>
            </template>
            <template #operation="{ row }">
              <el-button
                v-permission="'commission:edit'"
                link
                type="primary"
                @click="openEdit(row)"
                >编辑</el-button
              >
              <el-button
                link
                type="danger"
                :disabled="!isSuperAdmin"
                @click="onDelete(row)"
                >删除</el-button
              >
            </template>
          </BusinessTable>
        </el-tab-pane>

        <!-- Tab2 一键统一 -->
        <el-tab-pane label="一键统一分销佣金" name="unify">
          <el-alert
            title="为目标模型的所有启用分销商统一公开佣金(覆盖已有公开规则),私有比例保持不变。该操作不可撤销,请谨慎执行。"
            type="warning"
            show-icon
            class="mb-4!"
          />
          <el-form
            ref="batchFormRef"
            :model="batchForm"
            :rules="batchRules"
            label-width="130px"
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
                  :label="
                    m.type === 'image' ? `${m.displayName}(图)` : m.displayName
                  "
                  :value="m.id"
                />
              </el-select>
            </el-form-item>
            <el-form-item
              :label="batchIsImage ? '每张佣金(分)' : '长视频佣金(分)'"
              prop="longCommissionFen"
            >
              <el-input-number
                v-model="batchForm.longCommissionFen"
                :min="0"
                :precision="0"
              />
            </el-form-item>
            <el-form-item
              v-if="!batchIsImage"
              label="短视频折扣(bps)"
              prop="shortDiscountBps"
            >
              <el-input-number
                v-model="batchForm.shortDiscountBps"
                :min="0"
                :max="10000"
                :precision="0"
              />
              <span class="ml-2! text-gray-400! text-sm!"
                >0 = 不折扣;10000 = 免费</span
              >
            </el-form-item>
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

    <!-- 新增 / 编辑佣金规则 -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑佣金规则' : '新增佣金规则'"
      width="520px"
      destroy-on-close
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="formRules"
        label-width="130px"
      >
        <el-form-item label="分销商" prop="distributorId">
          <el-select
            v-model="form.distributorId"
            placeholder="请选择分销商"
            :disabled="isEdit"
            style="width: 100%"
          >
            <el-option
              v-for="d in distributorOptions"
              :key="d.id"
              :label="d.username"
              :value="d.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="模型" prop="modelId">
          <el-select
            v-model="form.modelId"
            placeholder="请选择模型"
            :disabled="isEdit"
            style="width: 100%"
          >
            <el-option
              v-for="m in modelOptions"
              :key="m.id"
              :label="
                m.type === 'image' ? `${m.displayName}(图)` : m.displayName
              "
              :value="m.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item
          :label="formIsImage ? '每张佣金(分)' : '长视频佣金(分)'"
          prop="longCommissionFen"
        >
          <el-input-number
            v-model="form.longCommissionFen"
            :min="0"
            :precision="0"
          />
        </el-form-item>
        <el-form-item
          v-if="!formIsImage"
          label="短视频折扣(bps)"
          prop="shortDiscountBps"
        >
          <el-input-number
            v-model="form.shortDiscountBps"
            :min="0"
            :max="10000"
            :precision="0"
          />
          <span class="ml-2! text-gray-400! text-sm!"
            >0 = 不折扣;10000 = 免费</span
          >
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
