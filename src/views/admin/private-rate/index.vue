<script setup lang="ts">
/**
 * 私有结算折算管理 —— 仅 SUPER_ADMIN 可见
 * 私有比例输入 0~100 整数(百分比),影响分销商结算金额折算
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
  batchSetPrivateRates,
  getPrivateRates,
  updatePrivateRate
} from "@/api/private-rate";
import { getDistributorOptions } from "@/api/customers";
import { getModelOptions } from "@/api/models";
import type { PrivateRate } from "@/types/admin";
import type { BusinessSearchItem } from "@/types/business";

defineOptions({ name: "AdminPrivateRate" });

const isSuperAdmin = computed(() =>
  useUserStoreHook().roles.includes("SUPER_ADMIN")
);
const modelOptions = ref<
  Array<{ id: string; displayName: string; type?: "video" | "image" }>
>([]);
const distributorOptions = ref<Array<{ id: string; username: string }>>([]);

/* ------------------------- 列表 ------------------------- */
const dataList = ref<PrivateRate[]>([]);
const loading = ref(false);
const total = ref(0);
const page = ref(1);
const pageSize = ref(10);

const searchItems: BusinessSearchItem[] = [
  {
    prop: "distributorId",
    label: "分销商",
    type: "select",
    placeholder: "请选择分销商"
  },
  { prop: "modelId", label: "模型", type: "select", placeholder: "请选择模型" }
];

const searchModel = reactive<Record<string, any>>({});

const columns: TableColumnList = [
  { label: "ID", prop: "id", width: 90 },
  { label: "分销商", prop: "distributorName", minWidth: 130 },
  { label: "类型", prop: "kind", width: 80, slot: "kind" },
  { label: "模型", prop: "modelDisplayName", minWidth: 160 },
  {
    label: "私有比例",
    prop: "privateRatePercent",
    width: 100,
    align: "right",
    slot: "percent"
  },
  { label: "生效时间", prop: "effectiveAt", minWidth: 160 },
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
    const res = await getPrivateRates({
      page: page.value,
      pageSize: pageSize.value,
      distributorId: searchModel.distributorId,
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

/* ------------------------- 编辑私有比例 ------------------------- */
const dialogVisible = ref(false);
const formRef = ref<FormInstance>();
const form = reactive({
  id: "",
  distributorName: "",
  modelDisplayName: "",
  privateRatePercent: 100
});
const formRules: FormRules = {
  privateRatePercent: [
    { required: true, message: "请输入私有比例", trigger: "blur" }
  ]
};

function openEdit(row: PrivateRate) {
  Object.assign(form, {
    id: row.id,
    distributorName: row.distributorName,
    modelDisplayName: row.modelDisplayName,
    privateRatePercent: row.privateRatePercent
  });
  dialogVisible.value = true;
}

function submitForm() {
  formRef.value?.validate(async valid => {
    if (!valid) return;
    const res = await updatePrivateRate(
      form.id,
      Number(form.privateRatePercent)
    );
    if (res.code === 200) {
      ElMessage.success("修改成功");
      dialogVisible.value = false;
      fetchData();
    } else {
      ElMessage.error(res.message);
    }
  });
}

/* ------------------------- 一键设置 ------------------------- */
const batchVisible = ref(false);
const batchFormRef = ref<FormInstance>();
const batchForm = reactive({ modelId: "", percent: 100, overwrite: true });
const batchRules: FormRules = {
  modelId: [{ required: true, message: "请选择目标模型", trigger: "change" }],
  percent: [{ required: true, message: "请输入私有比例", trigger: "blur" }]
};

function openBatch() {
  Object.assign(batchForm, { modelId: "", percent: 100, overwrite: true });
  batchVisible.value = true;
}

async function submitBatch() {
  batchFormRef.value?.validate(async valid => {
    if (!valid) return;
    const confirmed = await ElMessageBox.confirm(
      `确认将「${modelOptions.value.find(m => m.id === batchForm.modelId)?.displayName ?? batchForm.modelId}」下所有分销商的私有比例统一为 ${batchForm.percent}%?`,
      "二次确认",
      { type: "warning", confirmButtonText: "确认设置" }
    ).catch(() => false);
    if (!confirmed) return;
    const res = await batchSetPrivateRates({
      modelId: batchForm.modelId,
      percent: Number(batchForm.percent),
      overwrite: batchForm.overwrite
    });
    if (res.code === 200) {
      ElMessage.success(`已设置 ${res.data.updated} 条私有比例`);
      batchVisible.value = false;
      fetchData();
    } else {
      ElMessage.error(res.message);
    }
  });
}

/* ------------------------- 初始化 ------------------------- */
fetchData();
getModelOptions().then(res => {
  // 视频与图像模型均参与结算折算(私有比例影响结算金额)
  modelOptions.value = res.data;
  const item = searchItems.find(i => i.prop === "modelId");
  if (item)
    item.options = res.data.map(m => ({
      label: m.type === "image" ? `${m.displayName}(图)` : m.displayName,
      value: m.id
    }));
});
getDistributorOptions().then(res => {
  distributorOptions.value = res.data;
  const item = searchItems.find(i => i.prop === "distributorId");
  if (item)
    item.options = res.data.map(d => ({ label: d.username, value: d.id }));
});
</script>

<template>
  <div>
    <BusinessSearch
      :search-items="searchItems"
      @search="onSearch"
      @reset="onReset"
    />

    <el-card shadow="never">
      <template #header>
        <span class="font-bold"
          >私有结算折算比例(影响分销商结算金额,需谨慎修改)</span
        >
      </template>

      <BusinessTable
        v-model:page="page"
        v-model:page-size="pageSize"
        :data="dataList"
        :columns="columns"
        :total="total"
        :loading="loading"
        title="私有比例列表"
        @change="onPageChange"
        @refresh="fetchData"
      >
        <template #buttons>
          <el-button
            :disabled="!isSuperAdmin"
            type="warning"
            @click="openBatch"
          >
            <el-icon class="mr-1!"
              ><IconifyIconOnline icon="ep:set-up" /></el-icon
            >一键设置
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
        <template #percent="{ row }">
          <el-tag
            :type="row.privateRatePercent >= 100 ? 'success' : 'warning'"
            size="small"
          >
            {{ row.privateRatePercent }}%
          </el-tag>
        </template>
        <template #operation="{ row }">
          <el-button
            :disabled="!isSuperAdmin"
            link
            type="primary"
            @click="openEdit(row)"
            >编辑</el-button
          >
        </template>
      </BusinessTable>
    </el-card>

    <!-- 编辑私有比例 -->
    <el-dialog
      v-model="dialogVisible"
      title="编辑私有比例"
      width="460px"
      destroy-on-close
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="formRules"
        label-width="110px"
      >
        <el-form-item label="分销商">
          <el-input :model-value="form.distributorName" disabled />
        </el-form-item>
        <el-form-item label="模型">
          <el-input :model-value="form.modelDisplayName" disabled />
        </el-form-item>
        <el-form-item label="私有比例(%)" prop="privateRatePercent">
          <el-input-number
            v-model="form.privateRatePercent"
            :min="0"
            :max="100"
            :precision="0"
          />
          <span class="ml-2! text-gray-400! text-sm!">0~100 整数</span>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :disabled="!isSuperAdmin" @click="submitForm"
          >保存</el-button
        >
      </template>
    </el-dialog>

    <!-- 一键设置 -->
    <el-dialog
      v-model="batchVisible"
      title="一键设置私有比例"
      width="480px"
      destroy-on-close
    >
      <el-alert
        title="统一设置某模型下所有分销商的私有比例;关闭「覆盖已有」则只补全缺失记录"
        type="warning"
        show-icon
        class="mb-4!"
      />
      <el-form
        ref="batchFormRef"
        :model="batchForm"
        :rules="batchRules"
        label-width="120px"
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
        <el-form-item label="私有比例(%)" prop="percent">
          <el-input-number
            v-model="batchForm.percent"
            :min="0"
            :max="100"
            :precision="0"
          />
        </el-form-item>
        <el-form-item label="覆盖已有记录">
          <el-switch
            v-model="batchForm.overwrite"
            active-text="覆盖"
            inactive-text="仅补全"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="batchVisible = false">取消</el-button>
        <el-button type="warning" :disabled="!isSuperAdmin" @click="submitBatch"
          >确认设置</el-button
        >
      </template>
    </el-dialog>
  </div>
</template>
