<script setup lang="ts">
/**
 * 分销商管理:搜索 + 分页列表 + 新增/编辑/禁用 + 查看客户列表 + 查看结算历史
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
  createDistributor,
  getDistributors,
  getDistributorCustomers,
  getDistributorSettlements,
  settleDistributor,
  toggleDistributorStatus,
  updateDistributor
} from "@/api/distributors";
import type { Customer, Distributor } from "@/types/admin";
import type { BusinessSearchItem } from "@/types/business";
import type { SettlementSummary } from "@/types/distributor";

defineOptions({ name: "AdminDistributors" });

const isSuperAdmin = computed(() =>
  useUserStoreHook().roles.includes("SUPER_ADMIN")
);

/* ------------------------- 列表 ------------------------- */
const dataList = ref<Distributor[]>([]);
const loading = ref(false);
const total = ref(0);
const page = ref(1);
const pageSize = ref(10);

const searchItems: BusinessSearchItem[] = [
  {
    prop: "username",
    label: "用户名",
    type: "input",
    placeholder: "请输入用户名"
  },
  {
    prop: "isActive",
    label: "是否启用",
    type: "select",
    placeholder: "请选择状态",
    options: [
      { label: "启用", value: "true" },
      { label: "禁用", value: "false" }
    ]
  }
];

const searchModel = reactive<Record<string, any>>({});

const columns: TableColumnList = [
  { label: "ID", prop: "id", width: 110 },
  { label: "用户名", prop: "username", minWidth: 120 },
  { label: "邮箱", prop: "email", minWidth: 170 },
  { label: "绑定客户数", prop: "customerCount", width: 100, align: "right" },
  { label: "生图任务数", prop: "imageTaskCount", width: 100, align: "right" },
  { label: "视频任务数", prop: "videoTaskCount", width: 100, align: "right" },
  { label: "状态", prop: "isActive", width: 90, slot: "status" },
  { label: "创建时间", prop: "createdAt", minWidth: 150 },
  {
    label: "操作",
    prop: "operation",
    width: 400,
    fixed: "right",
    slot: "operation"
  }
];

async function fetchData() {
  loading.value = true;
  try {
    const res = await getDistributors({
      page: page.value,
      pageSize: pageSize.value,
      username: searchModel.username,
      isActive: searchModel.isActive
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

/* ------------------------- 新增分销商 ------------------------- */
const addVisible = ref(false);
const addFormRef = ref<FormInstance>();
const addForm = reactive({ username: "", email: "", password: "" });
const addRules: FormRules = {
  username: [
    { required: true, message: "请输入用户名", trigger: "blur" },
    {
      pattern: /^[a-zA-Z0-9_-]{3,32}$/,
      message: "3~32 位字母/数字/下划线/中划线",
      trigger: "blur"
    }
  ],
  // 邮箱选填:pattern 规则对空串跳过校验,填写后才校验格式(type:"email" 会把空串也拿去跑正则而误报,勿用)
  email: [
    {
      pattern: /^$|^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      message: "邮箱格式不正确",
      trigger: "blur"
    }
  ],
  password: [{ min: 6, message: "密码至少 6 位", trigger: "blur" }]
};

function openAdd() {
  Object.assign(addForm, { username: "", email: "", password: "" });
  addVisible.value = true;
}

function submitAdd() {
  addFormRef.value?.validate(async valid => {
    if (!valid) return;
    const res = await createDistributor({ ...addForm });
    if (res.code === 200) {
      ElMessage.success("分销商创建成功");
      addVisible.value = false;
      await ElMessageBox.alert(
        `初始密码:${res.data.tempPassword}`,
        "请妥善保管临时密码",
        {
          confirmButtonText: "知道了"
        }
      );
      fetchData();
    } else {
      ElMessage.error(res.message);
    }
  });
}

/* ------------------------- 编辑分销商 ------------------------- */
const editVisible = ref(false);
const editFormRef = ref<FormInstance>();
const editForm = reactive({ id: "", username: "", email: "", isActive: true });
const editRules: FormRules = {
  username: [
    { required: true, message: "请输入用户名", trigger: "blur" },
    {
      pattern: /^[a-zA-Z0-9_-]{3,32}$/,
      message: "3~32 位字母/数字/下划线/中划线",
      trigger: "blur"
    }
  ],
  // 邮箱选填:pattern 规则对空串跳过校验,填写后才校验格式(type:"email" 会把空串也拿去跑正则而误报,勿用)
  email: [
    {
      pattern: /^$|^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      message: "邮箱格式不正确",
      trigger: "blur"
    }
  ]
};

function openEdit(row: Distributor) {
  Object.assign(editForm, {
    id: row.id,
    username: row.username,
    email: row.email,
    isActive: row.isActive
  });
  editVisible.value = true;
}

function submitEdit() {
  editFormRef.value?.validate(async valid => {
    if (!valid) return;
    const res = await updateDistributor(editForm.id, {
      username: editForm.username,
      email: editForm.email,
      isActive: editForm.isActive
    });
    if (res.code === 200) {
      ElMessage.success("修改成功");
      editVisible.value = false;
      fetchData();
    } else {
      ElMessage.error(res.message);
    }
  });
}

/* ------------------------- 禁用 / 启用 ------------------------- */
async function onToggleStatus(row: Distributor) {
  const action = row.isActive ? "禁用" : "启用";
  const confirmed = await ElMessageBox.confirm(
    `确认${action}分销商「${row.username}」?禁用后其名下客户将无法通过该分销商结算。`,
    "提示",
    { type: "warning" }
  ).catch(() => false);
  if (!confirmed) return;
  const res = await toggleDistributorStatus(row.id);
  if (res.code === 200) {
    ElMessage.success(`已${action}`);
    fetchData();
  } else {
    ElMessage.error(res.message);
  }
}

/* ------------------------- 查看客户列表 ------------------------- */
const customerDialogVisible = ref(false);
const customerList = ref<Customer[]>([]);
const customerDialogLoading = ref(false);
const currentDistributorName = ref("");

const customerColumns: TableColumnList = [
  { label: "客户 ID", prop: "id", width: 110 },
  { label: "用户名", prop: "username", minWidth: 110 },
  { label: "邮箱", prop: "email", minWidth: 170 },
  { label: "状态", prop: "isActive", width: 90, slot: "status" },
  { label: "注册时间", prop: "createdAt", minWidth: 150 }
];

async function openCustomers(row: Distributor) {
  currentDistributorName.value = row.username;
  customerDialogVisible.value = true;
  customerDialogLoading.value = true;
  try {
    const res = await getDistributorCustomers(row.id);
    customerList.value = res.data;
  } finally {
    customerDialogLoading.value = false;
  }
}

/* ------------------------- 查看结算历史 ------------------------- */
const settlementDialogVisible = ref(false);
const settlementList = ref<SettlementSummary[]>([]);
const settlementDialogLoading = ref(false);

const settlementColumns: TableColumnList = [
  { label: "结算 ID", prop: "id", width: 110 },
  { label: "确认时间", prop: "confirmedAt", minWidth: 160 },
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
    label: "结算金额(元)",
    prop: "settlementAmountFen",
    width: 130,
    align: "right",
    slot: "amount"
  },
  { label: "状态", prop: "status", width: 100, slot: "status" }
];

async function openSettlements(row: Distributor) {
  currentDistributorName.value = row.username;
  settlementDialogVisible.value = true;
  settlementDialogLoading.value = true;
  try {
    const res = await getDistributorSettlements(row.id);
    settlementList.value = res.data;
  } finally {
    settlementDialogLoading.value = false;
  }
}

/* ------------------------- 一键结算 ------------------------- */
async function handleSettle(row: Distributor) {
  // 兜底:两计数为 0 时按钮已禁用,这里再防一手
  if (row.imageTaskCount === 0 && row.videoTaskCount === 0) {
    ElMessage.warning("该分销商无可结算任务");
    return;
  }
  const confirmed = await ElMessageBox.confirm(
    `确认对「${row.username}」进行结算?此操作将清零该分销商的所有待结算任务(生图 ${row.imageTaskCount} 个,视频 ${row.videoTaskCount} 个),并生成结算记录。`,
    "结算确认",
    { type: "warning" }
  ).catch(() => false);
  if (!confirmed) return;
  const res = await settleDistributor(row.id);
  if (res.code === 200) {
    ElMessage.success("结算成功,已生成结算记录");
    fetchData();
  } else {
    ElMessage.error(res.message);
  }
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
        title="分销商列表"
        @change="onPageChange"
        @refresh="fetchData"
      >
        <template #buttons>
          <el-button
            v-permission="'distributor:create'"
            type="primary"
            @click="openAdd"
          >
            <el-icon class="mr-1!"><IconifyIconOnline icon="ep:plus" /></el-icon
            >新增分销商
          </el-button>
        </template>

        <template #status="{ row }">
          <el-tag :type="row.isActive ? 'success' : 'danger'" size="small">
            {{ row.isActive ? "启用" : "禁用" }}
          </el-tag>
        </template>
        <template #operation="{ row }">
          <el-button
            v-if="isSuperAdmin"
            link
            type="primary"
            :disabled="row.imageTaskCount === 0 && row.videoTaskCount === 0"
            @click="handleSettle(row)"
            >结算</el-button
          >
          <el-button
            v-permission="'distributor:edit'"
            link
            type="primary"
            @click="openEdit(row)"
            >编辑</el-button
          >
          <el-button
            v-permission="'distributor:customers:view'"
            link
            type="primary"
            @click="openCustomers(row)"
            >查看客户</el-button
          >
          <el-button
            v-permission="'distributor:settlements:view'"
            link
            type="primary"
            @click="openSettlements(row)"
            >结算历史</el-button
          >
          <el-button
            v-permission="'distributor:status'"
            link
            :type="row.isActive ? 'danger' : 'success'"
            @click="onToggleStatus(row)"
          >
            {{ row.isActive ? "禁用" : "启用" }}
          </el-button>
        </template>
      </BusinessTable>
    </el-card>

    <!-- 新增分销商 -->
    <el-dialog
      v-model="addVisible"
      title="新增分销商"
      width="480px"
      destroy-on-close
    >
      <el-form
        ref="addFormRef"
        :model="addForm"
        :rules="addRules"
        label-width="90px"
      >
        <el-form-item label="用户名" prop="username">
          <el-input
            v-model="addForm.username"
            placeholder="3~32 位字母/数字/下划线/中划线"
          />
        </el-form-item>
        <el-form-item label="初始密码" prop="password">
          <el-input
            v-model="addForm.password"
            placeholder="留空则自动生成临时密码"
          />
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="addForm.email" placeholder="选填" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="addVisible = false">取消</el-button>
        <el-button type="primary" @click="submitAdd">创建</el-button>
      </template>
    </el-dialog>

    <!-- 编辑分销商 -->
    <el-dialog
      v-model="editVisible"
      title="编辑分销商"
      width="480px"
      destroy-on-close
    >
      <el-form
        ref="editFormRef"
        :model="editForm"
        :rules="editRules"
        label-width="90px"
      >
        <el-form-item label="用户名" prop="username">
          <el-input v-model="editForm.username" />
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="editForm.email" />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch
            v-model="editForm.isActive"
            active-text="启用"
            inactive-text="禁用"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="primary" @click="submitEdit">保存</el-button>
      </template>
    </el-dialog>

    <!-- 查看客户列表 -->
    <el-dialog
      v-model="customerDialogVisible"
      :title="`客户列表 - ${currentDistributorName}`"
      width="720px"
      destroy-on-close
    >
      <BusinessTable
        :data="customerList"
        :columns="customerColumns"
        :total="customerList.length"
        :loading="customerDialogLoading"
        title=""
      >
        <template #status="{ row }">
          <el-tag :type="row.isActive ? 'success' : 'danger'" size="small">
            {{ row.isActive ? "启用" : "禁用" }}
          </el-tag>
        </template>
      </BusinessTable>
    </el-dialog>

    <!-- 查看结算历史 -->
    <el-dialog
      v-model="settlementDialogVisible"
      :title="`结算历史 - ${currentDistributorName}`"
      width="720px"
      destroy-on-close
    >
      <BusinessTable
        :data="settlementList"
        :columns="settlementColumns"
        :total="settlementList.length"
        :loading="settlementDialogLoading"
        title=""
      >
        <template #amount="{ row }">
          <span class="font-medium!"
            >￥{{ (row.settlementAmountFen / 100).toFixed(2) }}</span
          >
        </template>
        <template #status>
          <el-tag type="success" size="small">已确认</el-tag>
        </template>
      </BusinessTable>
    </el-dialog>
  </div>
</template>
