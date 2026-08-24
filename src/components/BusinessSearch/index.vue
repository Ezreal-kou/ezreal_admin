<script setup lang="ts">
/**
 * BusinessSearch —— 业务搜索表单
 * 配置驱动(输入框 / 单选 / 多选 / 日期范围),内置查询 / 重置按钮
 * 用法:
 *   <BusinessSearch :search-items="searchItems" @search="onSearch" @reset="onReset" />
 * 事件:
 *   @search(model) —— 点击查询,model 为表单数据对象(date-range 字段为 [start, end] 数组)
 *   @reset()       —— 点击重置,表单恢复初始值
 */
import { computed, reactive, watch } from "vue";
import type { BusinessSearchItem } from "@/types/business";

defineOptions({ name: "BusinessSearch" });

const props = withDefaults(
  defineProps<{
    searchItems: BusinessSearchItem[];
    /** 查询按钮 loading */
    loading?: boolean;
  }>(),
  {
    loading: false
  }
);

const emit = defineEmits<{
  search: [model: Record<string, any>];
  reset: [];
}>();

/** 表单模型 */
const model = reactive<Record<string, any>>({});

function defaultVal(item: BusinessSearchItem) {
  return item.type === "date-range" ? [null, null] : "";
}

/** 重建表单模型(searchItems 变化时) */
watch(
  () => props.searchItems,
  items => {
    Object.keys(model).forEach(k => delete model[k]);
    items.forEach(item => (model[item.prop] = defaultVal(item)));
  },
  { immediate: true }
);

function isInput(item: BusinessSearchItem) {
  return !item.type || item.type === "input";
}
function isSelect(item: BusinessSearchItem) {
  return item.type === "select" || item.type === "multi-select";
}
function isDateRange(item: BusinessSearchItem) {
  return item.type === "date-range";
}

function onSearch() {
  emit("search", { ...model });
}

function onReset() {
  props.searchItems.forEach(item => (model[item.prop] = defaultVal(item)));
  emit("reset");
}

/** 操作按钮栅格宽度(保持每行 4 个搜索条件时按钮列尽量窄) */
const actionSpan = computed(() => 3);
</script>

<template>
  <el-card shadow="never" class="mb-4!">
    <el-form inline>
      <el-row :gutter="16">
        <el-col
          v-for="item in searchItems"
          :key="item.prop"
          :span="item.span || 5"
          :xs="24"
          :md="item.span || 5"
        >
          <el-form-item :label="item.label" style="width: 100%">
            <el-input
              v-if="isInput(item)"
              v-model="model[item.prop]"
              :placeholder="item.placeholder || `请输入${item.label}`"
              clearable
              style="width: 100%"
            />
            <el-select
              v-else-if="isSelect(item)"
              v-model="model[item.prop]"
              :placeholder="item.placeholder || `请选择${item.label}`"
              clearable
              :multiple="item.type === 'multi-select'"
              style="width: 100%"
            >
              <el-option
                v-for="opt in item.options"
                :key="opt.value"
                :label="opt.label"
                :value="opt.value"
              />
            </el-select>
            <el-date-picker
              v-else-if="isDateRange(item)"
              v-model="model[item.prop]"
              type="daterange"
              :value-format="item.valueFormat || 'YYYY-MM-DD HH:mm:ss'"
              range-separator="至"
              start-placeholder="开始时间"
              end-placeholder="结束时间"
              style="width: 100%"
            />
          </el-form-item>
        </el-col>
        <el-col :span="actionSpan" :xs="24">
          <el-form-item>
            <el-button type="primary" :loading="loading" @click="onSearch">
              查询
            </el-button>
            <el-button @click="onReset">重置</el-button>
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
  </el-card>
</template>
