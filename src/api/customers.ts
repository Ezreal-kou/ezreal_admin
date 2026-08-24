/**
 * 客户管理 API(Http)
 * 与后端 /admin/customers 系列接口对接，函数签名与 Mock 版保持一致（视图零改动）
 */
import { http } from "@/utils/http";
import type { Customer, CustomerPointRecord } from "@/types/admin";
import type { ApiResponse, PageResult } from "@/types/business";

export interface CustomerQueryParams {
  page?: number;
  pageSize?: number;
  username?: string;
  email?: string;
  /** 是否启用 "true" | "false" */
  isActive?: string;
  distributorId?: string;
}

/** 客户列表(搜索 + 分页) */
export function getCustomers(
  params: CustomerQueryParams = {}
): Promise<ApiResponse<PageResult<Customer>>> {
  return http.request<ApiResponse<PageResult<Customer>>>(
    "get",
    "/admin/customers",
    { params }
  );
}

/** 客户下拉选项 */
export function getCustomerOptions(): Promise<
  ApiResponse<Array<{ id: string; username: string }>>
> {
  return http.request<ApiResponse<Array<{ id: string; username: string }>>>(
    "get",
    "/admin/customers/options"
  );
}

/** 分销商下拉选项(绑定/改绑分销商用,仅启用分销商) */
export function getDistributorOptions(): Promise<
  ApiResponse<Array<{ id: string; username: string }>>
> {
  return http.request<ApiResponse<Array<{ id: string; username: string }>>>(
    "get",
    "/admin/customers/distributor-options"
  );
}

/** 新增客户,初始密码必填,返回临时密码(与所填一致) */
export function createCustomer(data: {
  username: string;
  email?: string;
  password: string;
}): Promise<ApiResponse<{ customer: Customer; tempPassword: string }>> {
  return http.request<
    ApiResponse<{ customer: Customer; tempPassword: string }>
  >("post", "/admin/customers", { data });
}

/** 重置客户登录密码(兜底:忘密码/存量弱密码客户),返回临时密码 */
export function resetCustomerPassword(
  customerId: string,
  password: string
): Promise<ApiResponse<{ customerId: string; tempPassword: string }>> {
  return http.request<
    ApiResponse<{ customerId: string; tempPassword: string }>
  >("post", `/admin/customers/${customerId}/reset-password`, {
    data: { password }
  });
}

/** 编辑客户基本信息(用户名、邮箱、启用状态) */
export function updateCustomer(
  id: string,
  data: Partial<Pick<Customer, "username" | "email" | "isActive">>
): Promise<ApiResponse<Customer>> {
  return http.request<ApiResponse<Customer>>("put", `/admin/customers/${id}`, {
    data
  });
}

/** 启用 / 禁用客户 */
export function toggleCustomerStatus(
  id: string
): Promise<ApiResponse<Customer>> {
  return http.request<ApiResponse<Customer>>(
    "put",
    `/admin/customers/${id}/toggle`
  );
}

/** 调整客户积分(正/负),记录流水 */
export function adjustCustomerPoints(
  customerId: string,
  amount: number,
  reason: string
): Promise<
  ApiResponse<{ customerId: string; amount: number; balanceAfter: number }>
> {
  return http.request<
    ApiResponse<{ customerId: string; amount: number; balanceAfter: number }>
  >("post", `/admin/customers/${customerId}/points`, {
    data: { amount, reason }
  });
}

/** 查看客户积分流水 */
export function getPointLedger(
  customerId: string
): Promise<ApiResponse<CustomerPointRecord[]>> {
  return http.request<ApiResponse<CustomerPointRecord[]>>(
    "get",
    `/admin/customers/${customerId}/points-ledger`
  );
}

/** 绑定 / 改绑 / 解绑分销商 */
export function bindDistributor(
  customerId: string,
  distributorId: string | null
): Promise<ApiResponse<Customer>> {
  return http.request<ApiResponse<Customer>>(
    "put",
    `/admin/customers/${customerId}/bind`,
    { data: { distributorId } }
  );
}
