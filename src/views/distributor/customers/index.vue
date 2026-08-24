<script setup lang="ts">
/**
 * 我的客户(只读,不含积分等敏感数据) —— 支持分销商自助新增客户(自动绑定到当前分销商)
 */
import { reactive, ref } from "vue";
import { ElMessage, type FormInstance, type FormRules } from "element-plus";
import { createMyCustomer, getMyCustomers } from "@/api/distributor";
import type { DistributorCustomer } from "@/types/distributor";

defineOptions({ name: "DistributorCustomers" });

const dataList = ref<DistributorCustomer[]>([]);
const loading = ref(false);

const columns: TableColumnList = [
  { label: "客户 ID", prop: "id", width: 110 },
  { label: "用户名", prop: "username", minWidth: 120 },
  { label: "邮箱", prop: "email", minWidth: 200 },
  { label: "状态", prop: "isActive", width: 90, slot: "status" },
  { label: "注册时间", prop: "createdAt", minWidth: 160 }
];

async function fetchData() {
  loading.value = true;
  try {
    const res = await getMyCustomers();
    dataList.value = res.data;
  } finally {
    loading.value = false;
  }
}

/* ------------------------- 新增客户 ------------------------- */
const addVisible = ref(false);
const addFormRef = ref<FormInstance>();
const addForm = reactive({ username: "", email: "", password: "" });
const addRules: FormRules = {
  username: [
    { required: true, message: "请输入用户名", trigger: "blur" },
    {
      pattern: /^[A-Za-z][A-Za-z0-9_.-]{3,31}$/,
      message: "用户名需以字母开头，4~32 位字母/数字/下划线/中划线/点",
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
  password: [
    { required: true, message: "请输入密码", trigger: "blur" },
    {
      pattern: /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{6,64}$/,
      message: "密码需同时包含字母和数字",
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
    const res = await createMyCustomer({ ...addForm });
    if (res.code === 200) {
      ElMessage.success(`客户创建成功，初始密码：${res.data.tempPassword}`);
      addVisible.value = false;
      fetchData();
    } else {
      ElMessage.error(res.message);
    }
  });
}

fetchData();
</script>

<template>
  <div>
    <el-card shadow="never">
      <BusinessTable
        :data="dataList"
        :columns="columns"
        :total="dataList.length"
        :loading="loading"
        title="我的客户(只读)"
        @refresh="fetchData"
      >
        <template #buttons>
          <el-button type="primary" @click="openAdd">
            <el-icon class="mr-1!"><IconifyIconOnline icon="ep:plus" /></el-icon
            >新增客户
          </el-button>
        </template>
        <template #status="{ row }">
          <el-tag :type="row.isActive ? 'success' : 'info'" size="small">
            {{ row.isActive ? "启用" : "停用" }}
          </el-tag>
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
            placeholder="4~32 位，以字母开头"
          />
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="addForm.email" placeholder="选填" clearable />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input
            v-model="addForm.password"
            type="password"
            show-password
            placeholder="6~64 位，含字母+数字"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="addVisible = false">取消</el-button>
        <el-button type="primary" @click="submitAdd">创建</el-button>
      </template>
    </el-dialog>
  </div>
</template>
