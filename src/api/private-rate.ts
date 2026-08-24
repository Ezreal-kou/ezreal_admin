/**
 * 私有结算折算管理 API(Http) —— 仅 SUPER_ADMIN
 * 私有比例输入 0~100 整数(代表百分比)
 * 与后端 /admin/private-rates 系列接口对接，函数签名与 Mock 版保持一致（视图零改动）
 */
import { http } from "@/utils/http";
import type { PrivateRate } from "@/types/admin";
import type { ApiResponse, PageResult } from "@/types/business";

export interface PrivateRateQueryParams {
  page?: number;
  pageSize?: number;
  distributorId?: string;
  modelId?: string;
}

/** 私有结算比例列表 */
export function getPrivateRates(
  params: PrivateRateQueryParams = {}
): Promise<ApiResponse<PageResult<PrivateRate>>> {
  return http.request<ApiResponse<PageResult<PrivateRate>>>(
    "get",
    "/admin/private-rates",
    { params }
  );
}

/** 修改私有比例(0~100 整数) */
export function updatePrivateRate(
  id: string,
  percent: number
): Promise<ApiResponse<PrivateRate>> {
  return http.request<ApiResponse<PrivateRate>>(
    "put",
    `/admin/private-rates/${id}`,
    { data: { percent } }
  );
}

/**
 * 一键设置:统一设置某模型下所有分销商的私有比例
 * overwrite=true 覆盖已有记录;false 仅补全缺失记录
 */
export function batchSetPrivateRates(data: {
  modelId: string;
  percent: number;
  overwrite: boolean;
}): Promise<ApiResponse<{ updated: number; modelName: string }>> {
  return http.request<ApiResponse<{ updated: number; modelName: string }>>(
    "put",
    "/admin/private-rates/batch",
    { data }
  );
}
