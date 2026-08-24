/**
 * 价格管理 API(Http):客户积分价格 + 分销佣金价格
 * 所有价格修改只影响新任务,历史任务不变
 * 与后端 /admin/pricing 系列接口对接，函数签名与 Mock 版保持一致（视图零改动）
 */
import { http } from "@/utils/http";
import type {
  CommissionRule,
  CustomerDefaultPrice,
  CustomerPriceOverride
} from "@/types/admin";
import type { ApiResponse, PageResult } from "@/types/business";
import type { DurationBucket } from "@/types/business";

/* ============================ 客户积分价格 ============================ */

/** 系统默认价格表(模型 × {shortPrice, longPrice} 透视结构) */
export function getDefaultPrices(): Promise<
  ApiResponse<CustomerDefaultPrice[]>
> {
  return http.request<ApiResponse<CustomerDefaultPrice[]>>(
    "get",
    "/admin/pricing/default-prices"
  );
}

export interface CustomerOverrideQueryParams {
  page?: number;
  pageSize?: number;
  customerName?: string;
  modelId?: string;
}

/** 客户专属覆盖价格列表 */
export function getCustomerOverrides(
  params: CustomerOverrideQueryParams = {}
): Promise<ApiResponse<PageResult<CustomerPriceOverride>>> {
  return http.request<ApiResponse<PageResult<CustomerPriceOverride>>>(
    "get",
    "/admin/pricing/customer-overrides",
    { params }
  );
}

export interface CustomerOverrideInput {
  customerId: string;
  modelId: string;
  durationBucket: DurationBucket;
  points: number;
}

/** 新增客户专属价格 */
export function createCustomerOverride(
  data: CustomerOverrideInput
): Promise<ApiResponse<CustomerPriceOverride>> {
  return http.request<ApiResponse<CustomerPriceOverride>>(
    "post",
    "/admin/pricing/customer-overrides",
    { data }
  );
}

/** 编辑客户专属价格 */
export function updateCustomerOverride(
  id: string,
  points: number
): Promise<ApiResponse<CustomerPriceOverride>> {
  return http.request<ApiResponse<CustomerPriceOverride>>(
    "put",
    `/admin/pricing/customer-overrides/${id}`,
    { data: { points } }
  );
}

/** 删除客户专属价格 */
export function deleteCustomerOverride(id: string): Promise<ApiResponse<null>> {
  return http.request<ApiResponse<null>>(
    "delete",
    `/admin/pricing/customer-overrides/${id}`
  );
}

/**
 * 一键统一模型价格(写模型文档价格字段,仅影响新任务)。
 * 按计费模式传字段:fixed/图像 → shortPoints(+longPoints);per_second → pricePerSecondPoints。
 */
export function batchSetCustomerPrices(data: {
  modelId: string;
  /** 固定模式 SHORT 桶 / 图像单张价(积分) */
  shortPoints?: number;
  /** 固定模式 LONG 桶价(积分;图像模型后端恒 0,可不传) */
  longPoints?: number;
  /** 每秒价格(积分;仅 per_second 模式) */
  pricePerSecondPoints?: number;
}): Promise<ApiResponse<{ updated: number; modelName: string }>> {
  return http.request<ApiResponse<{ updated: number; modelName: string }>>(
    "put",
    "/admin/pricing/customer-overrides/batch",
    { data }
  );
}

/* ============================ 分销佣金价格 ============================ */

export interface CommissionQueryParams {
  page?: number;
  pageSize?: number;
  distributorName?: string;
  modelId?: string;
}

/** 公开佣金规则列表 */
export function getCommissionRules(
  params: CommissionQueryParams = {}
): Promise<ApiResponse<PageResult<CommissionRule>>> {
  return http.request<ApiResponse<PageResult<CommissionRule>>>(
    "get",
    "/admin/pricing/commission-rules",
    { params }
  );
}

export interface CommissionInput {
  distributorId: string;
  modelId: string;
  longCommissionFen: number;
  shortDiscountBps: number;
}

/** 新增公开佣金规则 */
export function createCommissionRule(
  data: CommissionInput
): Promise<ApiResponse<CommissionRule>> {
  return http.request<ApiResponse<CommissionRule>>(
    "post",
    "/admin/pricing/commission-rules",
    { data }
  );
}

/** 编辑公开佣金规则 */
export function updateCommissionRule(
  id: string,
  data: Partial<Pick<CommissionRule, "longCommissionFen" | "shortDiscountBps">>
): Promise<ApiResponse<CommissionRule>> {
  return http.request<ApiResponse<CommissionRule>>(
    "put",
    `/admin/pricing/commission-rules/${id}`,
    { data }
  );
}

/** 删除公开佣金规则 */
export function deleteCommissionRule(id: string): Promise<ApiResponse<null>> {
  return http.request<ApiResponse<null>>(
    "delete",
    `/admin/pricing/commission-rules/${id}`
  );
}

/** 一键统一分销佣金价格:为每个启用分销商 upsert 目标模型的公开佣金(私有比例保持不变) */
export function batchSetCommissionRules(data: {
  modelId: string;
  longCommissionFen: number;
  shortDiscountBps: number;
}): Promise<ApiResponse<{ updated: number; modelName: string }>> {
  return http.request<ApiResponse<{ updated: number; modelName: string }>>(
    "put",
    "/admin/pricing/commission-rules/batch",
    { data }
  );
}
