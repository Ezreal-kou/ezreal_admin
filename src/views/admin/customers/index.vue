<script setup lang="ts">
/**
 * 客户管理:搜索 + 分页列表 + 新增/编辑/禁用/积分调整/绑定分销商/积分流水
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
  adjustCustomerPoints,
  bindDistributor,
  createCustomer,
  getCustomers,
  getDistributorOptions,
  getPointLedger,
  resetCustomerPassword,
  toggleCustomerStatus,
  updateCustomer
} from "@/api/customers";
import type { Customer, CustomerPointRecord } from "@/types/admin";
import type { BusinessSearchItem } from "@/types/business";
import { LEDGER_TYPE_LABEL } from "@/types/business";

defineOptions({ name: "AdminCustomers" });

const isSuperAdmin = computed(() =>
  useUserStoreHook().roles.includes("SUPER_ADMIN")
);

/* ------------------------- 列表 ------------------------- */
const dataList = ref<Customer[]>([]);
const loading = ref(false);
const total = ref(0);
const page = ref(1);
const pageSize = ref(10);
const distributorOptions = ref<Array<{ id: string; username: string }>>([]);

const searchItems: BusinessSearchItem[] = [
  {
    prop: "username",
    label: "用户名",
    type: "input",
    placeholder: "请输入用户名"
  },
  { prop: "email", label: "邮箱", type: "input", placeholder: "请输入邮箱" },
  {
    prop: "isActive",
    label: "是否启用",
    type: "select",
    placeholder: "请选择状态",
    options: [
      { label: "启用", value: "true" },
      { label: "禁用", value: "false" }
    ]
  },
  {
    prop: "distributorId",
    label: "绑定分销商",
    type: "select",
    placeholder: "请选择分销商"
  }
];

const searchModel = reactive<Record<string, any>>({});

const columns: TableColumnList = [
  { label: "ID", prop: "id", width: 110 },
  { label: "用户名", prop: "username", minWidth: 100 },
  { label: "邮箱", prop: "email", minWidth: 160 },
  { label: "角色", prop: "role", width: 100, slot: "role" },
  { label: "可用积分", prop: "availablePoints", width: 100, align: "right" },
  { label: "冻结积分", prop: "frozenPoints", width: 100, align: "right" },
  {
    label: "绑定分销商",
    prop: "distributorName",
    minWidth: 110,
    slot: "distributor"
  },
  { label: "状态", prop: "isActive", width: 90, slot: "status" },
  { label: "创建时间", prop: "createdAt", minWidth: 150 },
  {
    label: "操作",
    prop: "operation",
    width: 420,
    fixed: "right",
    slot: "operation"
  }
];

async function fetchData() {
  loading.value = true;
  try {
    const res = await getCustomers({
      page: page.value,
      pageSize: pageSize.value,
      username: searchModel.username,
      email: searchModel.email,
      isActive: searchModel.isActive,
      distributorId: searchModel.distributorId
    });
    dataList.value = res.data.list;
    total.value = res.data.total;
  } finally {
    loading.value = false;
  }
}

async function loadDistributorOptions() {
  const res = await getDistributorOptions();
  distributorOptions.value = res.data;
  const distItem = searchItems.find(i => i.prop === "distributorId");
  if (distItem)
    distItem.options = res.data.map(d => ({ label: d.username, value: d.id }));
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

/* ------------------------- 新增客户 ------------------------- */
const addVisible = ref(false);
const addFormRef = ref<FormInstance>();
const addForm = reactive({ username: "", email: "", password: "" });
const addRules: FormRules = {
  username: [
    { required: true, message: "请输入用户名", trigger: "blur" },
    {
      pattern: /^[a-zA-Z][a-zA-Z0-9_-]{3,31}$/,
      message: "字母开头,4~32 位字母/数字/下划线/中划线",
      trigger: "blur"
    }
  ],
  password: [
    { required: true, message: "请输入初始密码", trigger: "blur" },
    { min: 6, max: 64, message: "6~64 位", trigger: "blur" },
    {
      pattern: /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{6,64}$/,
      message: "密码需同时包含字母和数字",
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

function openAdd() {
  Object.assign(addForm, { username: "", email: "", password: "" });
  addVisible.value = true;
}

function submitAdd() {
  addFormRef.value?.validate(async valid => {
    if (!valid) return;
    const res = await createCustomer({ ...addForm });
    if (res.code === 200) {
      ElMessage.success("客户创建成功");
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

/* ------------------------- 编辑客户 ------------------------- */
const editVisible = ref(false);
const editFormRef = ref<FormInstance>();
const editForm = reactive<{
  id: string;
  username: string;
  email: string;
  isActive: boolean;
}>({
  id: "",
  username: "",
  email: "",
  isActive: true
});
const editRules: FormRules = {
  username: [
    { required: true, message: "请输入用户名", trigger: "blur" },
    {
      pattern: /^[a-zA-Z][a-zA-Z0-9_-]{3,31}$/,
      message: "字母开头,4~32 位字母/数字/下划线/中划线",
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

function openEdit(row: Customer) {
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
    const res = await updateCustomer(editForm.id, {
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

/* ------------------------- 重置密码 ------------------------- */
const resetVisible = ref(false);
const resetFormRef = ref<FormInstance>();
const resetForm = reactive({ customerId: "", customerName: "", password: "" });
const resetRules: FormRules = {
  password: [
    { required: true, message: "请输入新密码", trigger: "blur" },
    { min: 6, max: 64, message: "6~64 位", trigger: "blur" },
    {
      pattern: /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{6,64}$/,
      message: "密码需同时包含字母和数字",
      trigger: "blur"
    }
  ]
};

function openReset(row: Customer) {
  Object.assign(resetForm, {
    customerId: row.id,
    customerName: row.username,
    password: ""
  });
  resetVisible.value = true;
}

function submitReset() {
  resetFormRef.value?.validate(async valid => {
    if (!valid) return;
    const res = await resetCustomerPassword(
      resetForm.customerId,
      resetForm.password
    );
    if (res.code === 200) {
      ElMessage.success("密码重置成功");
      resetVisible.value = false;
      await ElMessageBox.alert(
        `新密码:${res.data.tempPassword}`,
        "请妥善保管新密码",
        {
          confirmButtonText: "知道了"
        }
      );
    } else {
      ElMessage.error(res.message);
    }
  });
}

/* ------------------------- 禁用 / 启用 ------------------------- */
async function onToggleStatus(row: Customer) {
  const action = row.isActive ? "禁用" : "启用";
  const confirmed = await ElMessageBox.confirm(
    `确认${action}客户「${row.username}」?`,
    "提示",
    { type: "warning" }
  ).catch(() => false);
  if (!confirmed) return;
  const res = await toggleCustomerStatus(row.id);
  if (res.code === 200) {
    ElMessage.success(`已${action}`);
    fetchData();
  } else {
    ElMessage.error(res.message);
  }
}

/* ------------------------- 积分调整 ------------------------- */
const pointsVisible = ref(false);
const pointsFormRef = ref<FormInstance>();
const pointsForm = reactive({
  customerId: "",
  customerName: "",
  amount: 0,
  reason: ""
});
const pointsRules: FormRules = {
  amount: [
    { required: true, message: "请输入调整数量", trigger: "blur" },
    {
      validator: (_r, v, cb) => {
        if (!Number.isInteger(Number(v)) || Number(v) === 0)
          cb(new Error("请输入非零整数"));
        else cb();
      },
      trigger: "blur"
    }
  ],
  reason: [{ required: true, message: "请填写备注", trigger: "blur" }]
};

function openPoints(row: Customer) {
  Object.assign(pointsForm, {
    customerId: row.id,
    customerName: row.username,
    amount: 0,
    reason: ""
  });
  pointsVisible.value = true;
}

function submitPoints() {
  pointsFormRef.value?.validate(async valid => {
    if (!valid) return;
    const res = await adjustCustomerPoints(
      pointsForm.customerId,
      Number(pointsForm.amount),
      pointsForm.reason
    );
    if (res.code === 200) {
      ElMessage.success(`积分调整成功,当前可用积分 ${res.data.balanceAfter}`);
      pointsVisible.value = false;
      fetchData();
    } else {
      ElMessage.error(res.message);
    }
  });
}

/* ------------------------- 绑定 / 改绑分销商 ------------------------- */
const bindVisible = ref(false);
const bindFormRef = ref<FormInstance>();
const bindForm = reactive({
  customerId: "",
  customerName: "",
  distributorId: null as string | null
});
const bindRules: FormRules = {};

function openBind(row: Customer) {
  Object.assign(bindForm, {
    customerId: row.id,
    customerName: row.username,
    distributorId: row.distributorId
  });
  bindVisible.value = true;
}

async function submitBind() {
  const res = await bindDistributor(
    bindForm.customerId,
    bindForm.distributorId
  );
  if (res.code === 200) {
    ElMessage.success(
      res.data.distributorName
        ? `已绑定分销商 ${res.data.distributorName}`
        : "已解绑"
    );
    bindVisible.value = false;
    fetchData();
  } else {
    ElMessage.error(res.message);
  }
}

function unbindDistributor() {
  bindForm.distributorId = null;
}

/* ------------------------- 查看积分流水 ------------------------- */
const ledgerVisible = ref(false);
const ledgerList = ref<CustomerPointRecord[]>([]);
const ledgerLoading = ref(false);
const ledgerCustomer = ref("");

async function openLedger(row: Customer) {
  ledgerCustomer.value = row.username;
  ledgerVisible.value = true;
  ledgerLoading.value = true;
  try {
    const res = await getPointLedger(row.id);
    ledgerList.value = res.data;
  } finally {
    ledgerLoading.value = false;
  }
}

const ledgerColumns: TableColumnList = [
  { label: "流水 ID", prop: "id", width: 140 },
  { label: "类型", prop: "type", width: 100, slot: "type" },
  {
    label: "数量",
    prop: "amountPoints",
    width: 90,
    align: "right",
    slot: "amount"
  },
  { label: "余额", prop: "balanceAfterPoints", width: 90, align: "right" },
  { label: "备注", prop: "reason", minWidth: 140 },
  { label: "时间", prop: "createdAt", minWidth: 150 }
];

/* ------------------------- 初始化 ------------------------- */
fetchData();
loadDistributorOptions();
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
        title="客户列表"
        @change="onPageChange"
        @refresh="fetchData"
      >
        <template #buttons>
          <el-button
            v-permission="'customer:create'"
            type="primary"
            @click="openAdd"
          >
            <el-icon class="mr-1!"><IconifyIconOnline icon="ep:plus" /></el-icon
            >新增客户
          </el-button>
        </template>

        <template #role="{ row }">
          <el-tag type="info" size="small">{{ row.role }}</el-tag>
        </template>
        <template #distributor="{ row }">
          <el-tag v-if="row.distributorName" effect="plain" size="small">{{
            row.distributorName
          }}</el-tag>
          <span v-else class="text-gray-400!">未绑定</span>
        </template>
        <template #status="{ row }">
          <el-tag :type="row.isActive ? 'success' : 'danger'" size="small">
            {{ row.isActive ? "启用" : "禁用" }}
          </el-tag>
        </template>
        <template #operation="{ row }">
          <el-button
            v-permission="'customer:edit'"
            link
            type="primary"
            @click="openEdit(row)"
            >编辑</el-button
          >
          <el-button
            v-permission="'customer:reset-password'"
            link
            type="warning"
            @click="openReset(row)"
            >重置密码</el-button
          >
          <el-button
            v-permission="'customer:bind'"
            link
            type="primary"
            @click="openBind(row)"
            >绑定分销商</el-button
          >
          <el-button
            link
            type="warning"
            :disabled="!isSuperAdmin"
            @click="openPoints(row)"
          >
            积分调整
          </el-button>
          <el-button
            v-permission="'customer:points:view'"
            link
            type="primary"
            @click="openLedger(row)"
            >积分流水</el-button
          >
          <el-button
            v-permission="'customer:status'"
            link
            :type="row.isActive ? 'danger' : 'success'"
            @click="onToggleStatus(row)"
          >
            {{ row.isActive ? "禁用" : "启用" }}
          </el-button>
        </template>
      </BusinessTable>
    </el-card>

    <!-- 新增客户 -->
    <el-dialog
      v-model="addVisible"
      title="新增客户"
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
            placeholder="字母开头,4~32 位字母/数字/下划线/中划线"
          />
        </el-form-item>
        <el-form-item label="初始密码" prop="password">
          <el-input
            v-model="addForm.password"
            show-password
            placeholder="6~64 位,含字母+数字"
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

    <!-- 重置密码 -->
    <el-dialog
      v-model="resetVisible"
      title="重置密码"
      width="480px"
      destroy-on-close
    >
      <el-form
        ref="resetFormRef"
        :model="resetForm"
        :rules="resetRules"
        label-width="90px"
      >
        <el-form-item label="客户">
          <el-input :model-value="resetForm.customerName" disabled />
        </el-form-item>
        <el-form-item label="新密码" prop="password">
          <el-input
            v-model="resetForm.password"
            show-password
            placeholder="6~64 位,含字母+数字"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="resetVisible = false">取消</el-button>
        <el-button type="warning" @click="submitReset">确认重置</el-button>
      </template>
    </el-dialog>

    <!-- 编辑客户 -->
    <el-dialog
      v-model="editVisible"
      title="编辑客户"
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
          <el-input
            v-model="editForm.username"
            placeholder="字母开头,4~32 位字母/数字/下划线/中划线"
          />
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

    <!-- 积分调整 -->
    <el-dialog
      v-model="pointsVisible"
      title="积分调整"
      width="480px"
      destroy-on-close
    >
      <el-alert
        :title="`客户:${pointsForm.customerName},当前可用积分以调整后实际余额为准`"
        type="info"
        show-icon
        class="mb-4!"
      />
      <el-form
        ref="pointsFormRef"
        :model="pointsForm"
        :rules="pointsRules"
        label-width="90px"
      >
        <el-form-item label="调整数量" prop="amount">
          <el-input-number v-model="pointsForm.amount" :step="10" />
          <span class="ml-2! text-gray-400! text-sm!">正数增加,负数扣减</span>
        </el-form-item>
        <el-form-item label="备注" prop="reason">
          <el-input
            v-model="pointsForm.reason"
            type="textarea"
            :rows="3"
            placeholder="请填写调整原因"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="pointsVisible = false">取消</el-button>
        <el-button
          type="warning"
          :disabled="!isSuperAdmin"
          @click="submitPoints"
          >确认调整</el-button
        >
      </template>
    </el-dialog>

    <!-- 绑定分销商 -->
    <el-dialog
      v-model="bindVisible"
      title="绑定 / 改绑分销商"
      width="480px"
      destroy-on-close
    >
      <el-form
        ref="bindFormRef"
        :model="bindForm"
        :rules="bindRules"
        label-width="90px"
      >
        <el-form-item label="客户">
          <el-input :model-value="bindForm.customerName" disabled />
        </el-form-item>
        <el-form-item label="分销商">
          <el-select
            v-model="bindForm.distributorId"
            placeholder="选择分销商(清空即解绑)"
            clearable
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
      </el-form>
      <template #footer>
        <el-button @click="bindVisible = false">取消</el-button>
        <el-button @click="unbindDistributor">解绑</el-button>
        <el-button type="primary" @click="submitBind">保存</el-button>
      </template>
    </el-dialog>

    <!-- 积分流水 -->
    <el-dialog
      v-model="ledgerVisible"
      title="积分流水"
      width="720px"
      destroy-on-close
    >
      <p class="mb-2! text-gray-400!">客户:{{ ledgerCustomer }}</p>
      <BusinessTable
        :data="ledgerList"
        :columns="ledgerColumns"
        :total="ledgerList.length"
        :loading="ledgerLoading"
        title=""
      >
        <template #type="{ row }">
          <el-tag size="small" effect="plain">{{
            LEDGER_TYPE_LABEL[row.type]
          }}</el-tag>
        </template>
        <template #amount="{ row }">
          <span
            :class="row.amountPoints >= 0 ? 'text-green-500!' : 'text-red-500!'"
          >
            {{ row.amountPoints >= 0 ? "+" : "" }}{{ row.amountPoints }}
          </span>
        </template>
      </BusinessTable>
    </el-dialog>
  </div>
</template>
