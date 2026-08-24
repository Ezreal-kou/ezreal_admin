<script setup lang="ts">
/**
 * 全局默认价格设置：图片默认单张价 + 视频默认计费模式/价格/分界秒数。
 * 展示为「元」，保存时换算为积分写后端（1元=100积分）；新建模型时按此预填。
 * 仅 SUPER_ADMIN 可保存（后端 PUT /admin/settings/model-defaults 为 @SuperAdminOnly），STAFF 只读。
 */
import { computed, onMounted, reactive, ref } from "vue";
import { ElMessage } from "element-plus";
import {
  getModelDefaultPrices,
  updateModelDefaultPrices
} from "@/api/settings";
import { pointsToYuan, yuanToPoints } from "@/utils/points";
import { useUserStoreHook } from "@/store/modules/user";

defineOptions({ name: "DefaultPriceSetting" });
const emit = defineEmits<{ (e: "saved"): void }>();

const isSuperAdmin = computed(() =>
  useUserStoreHook().roles.includes("SUPER_ADMIN")
);

const loading = ref(false);
const saving = ref(false);
const form = reactive({
  /** 图片默认单张价格(元) */
  imageYuan: 0.1,
  videoPricingType: "fixed" as "fixed" | "per_second",
  /** 视频默认固定-短视频价(元) */
  videoShortYuan: 0.5,
  /** 视频默认固定-长视频价(元) */
  videoLongYuan: 1,
  /** 视频默认每秒价格(元) */
  videoPerSecondYuan: 0.05,
  thresholdSeconds: 40
});

async function load() {
  loading.value = true;
  try {
    const res = await getModelDefaultPrices();
    const d = res.data;
    form.imageYuan = pointsToYuan(d.imagePrice);
    form.videoPricingType = d.videoPricingType;
    form.videoShortYuan = pointsToYuan(d.videoShortPrice);
    form.videoLongYuan = pointsToYuan(d.videoLongPrice);
    form.videoPerSecondYuan = pointsToYuan(d.videoPerSecond);
    form.thresholdSeconds = d.thresholdSeconds;
  } catch {
    // 读取失败保持内置默认值
  } finally {
    loading.value = false;
  }
}

async function save() {
  if (!isSuperAdmin.value) return;
  saving.value = true;
  try {
    const res = await updateModelDefaultPrices({
      imagePrice: yuanToPoints(form.imageYuan),
      videoPricingType: form.videoPricingType,
      videoShortPrice: yuanToPoints(form.videoShortYuan),
      videoLongPrice: yuanToPoints(form.videoLongYuan),
      videoPerSecond: yuanToPoints(form.videoPerSecondYuan),
      thresholdSeconds: form.thresholdSeconds
    });
    if (res.code === 200) {
      ElMessage.success("全局默认价格已保存");
      emit("saved");
    } else {
      ElMessage.error(res.message);
    }
  } finally {
    saving.value = false;
  }
}

onMounted(load);
</script>

<template>
  <el-card shadow="never" class="mb-4!">
    <template #header>
      <div class="flex items-center justify-between">
        <span>全局默认价格（新建模型时预填，仅超管可保存）</span>
        <el-button
          v-if="isSuperAdmin"
          type="primary"
          size="small"
          :loading="saving"
          @click="save"
          >保存</el-button
        >
      </div>
    </template>
    <el-form
      v-loading="loading"
      :model="form"
      label-width="160px"
      :disabled="!isSuperAdmin"
    >
      <el-row :gutter="16">
        <el-col :span="8">
          <el-form-item label="图片默认价格">
            <el-input-number
              v-model="form.imageYuan"
              :min="0.01"
              :precision="2"
              :step="0.01"
            />
            <span class="ml-2! text-gray-400! text-sm!">元/张</span>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="视频默认计费">
            <el-radio-group v-model="form.videoPricingType">
              <el-radio value="fixed">固定积分</el-radio>
              <el-radio value="per_second">每秒积分</el-radio>
            </el-radio-group>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="默认分界秒数">
            <el-input-number
              v-model="form.thresholdSeconds"
              :min="1"
              :precision="0"
            />
            <span class="ml-2! text-gray-400! text-sm!">秒</span>
          </el-form-item>
        </el-col>
      </el-row>
      <el-row :gutter="16">
        <el-col :span="8">
          <el-form-item label="视频固定-短视频价">
            <el-input-number
              v-model="form.videoShortYuan"
              :min="0.01"
              :precision="2"
              :step="0.01"
              :disabled="form.videoPricingType === 'per_second'"
            />
            <span class="ml-2! text-gray-400! text-sm!">元</span>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="视频固定-长视频价">
            <el-input-number
              v-model="form.videoLongYuan"
              :min="0.01"
              :precision="2"
              :step="0.01"
              :disabled="form.videoPricingType === 'per_second'"
            />
            <span class="ml-2! text-gray-400! text-sm!">元</span>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="视频每秒价格">
            <el-input-number
              v-model="form.videoPerSecondYuan"
              :min="0.01"
              :precision="2"
              :step="0.01"
              :disabled="form.videoPricingType === 'fixed'"
            />
            <span class="ml-2! text-gray-400! text-sm!">元/秒</span>
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
  </el-card>
</template>
