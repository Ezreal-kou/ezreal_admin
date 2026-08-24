/**
 * 分销商管理 API(Http)
 * 与后端 /admin/distributors 系列接口对接，函数签名与 Mock 版保持一致（视图零改动）
 */
import { http } from "@/utils/http";
import type { Customer, Distributor } from "@/types/admin";
import type { ApiResponse, PageResult } from "@/types/business";
import type { SettlementSummary } from "@/types/distributor";

export interface DistributorQueryParams {
  page?: number;
  pageSize?: number;
  username?: string;
  /** 是否启用 "true" | "false" */
  isActive?: string;
}

/** 分销商列表(后端已派生 customerCount / pendingSettlementCount / estimatedSettlementAmount) */
export function getDistributors(
  params: DistributorQueryParams = {}
): Promise<ApiResponse<PageResult<Distributor>>> {
  return http.request<ApiResponse<PageResult<Distributor>>>(
    "get",
    "/admin/distributors",
    { params }
  );
}

/** 新增分销商,返回临时密码 */
export function createDistributor(data: {
  username: string;
  email?: string;
}): Promise<ApiResponse<{ distributor: Distributor; tempPassword: string }>> {
  return http.request<
    ApiResponse<{ distributor: Distributor; tempPassword: string }>
  >("post", "/admin/distributors", { data });
}

/** 编辑分销商基本信息(用户名、邮箱、启用状态) */
export function updateDistributor(
  id: string,
  data: Partial<Pick<Distributor, "username" | "email" | "isActive">>
): Promise<ApiResponse<Distributor>> {
  return http.request<ApiResponse<Distributor>>(
    "put",
    `/admin/distributors/${id}`,
    { data }
  );
}

/** 启用 / 禁用分销商 */
export function toggleDistributorStatus(
  id: string
): Promise<ApiResponse<Distributor>> {
  return http.request<ApiResponse<Distributor>>(
    "put",
    `/admin/distributors/${id}/toggle`
  );
}

/** 查看某分销商名下所有客户 */
export function getDistributorCustomers(
  distributorId: string
): Promise<ApiResponse<Customer[]>> {
  return http.request<ApiResponse<Customer[]>>(
    "get",
    `/admin/distributors/${distributorId}/customers`
  );
}

/** 查看某分销商结算历史 */
export function getDistributorSettlements(
  distributorId: string
): Promise<ApiResponse<SettlementSummary[]>> {
  return http.request<ApiResponse<SettlementSummary[]>>(
    "get",
    `/admin/distributors/${distributorId}/settlements`
  );
}

/** 一键结算某分销商(SUPER_ADMIN):将名下已完成未结算任务标记已结算并生成结算记录,返回结算详情 */
export function settleDistributor(
  id: string
): Promise<ApiResponse<SettlementSummary>> {
  return http.request<ApiResponse<SettlementSummary>>(
    "post",
    `/admin/distributors/${id}/settle`
  );
}
