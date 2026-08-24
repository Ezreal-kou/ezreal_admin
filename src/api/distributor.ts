/**
 * 分销商工作台 API(Http)
 * 安全边界:不暴露积分、rawCount、私有比例等敏感数据,只返回最终折算后的数量
 * 与后端 /distributor 系列接口对接(当前登录用户即当前分销商)，函数签名与 Mock 版保持一致
 */
import { http } from "@/utils/http";
import type {
  DistributorCommission,
  DistributorCustomer,
  DistributorOverview,
  PendingSettlementResult,
  Settlement,
  SettlementSummary
} from "@/types/distributor";
import type { ApiResponse } from "@/types/business";

/** 工作台概览:统计卡 + 近期结算 + 公开佣金摘要 */
export function getDistributorOverview(): Promise<
  ApiResponse<DistributorOverview>
> {
  return http.request<ApiResponse<DistributorOverview>>(
    "get",
    "/distributor/overview"
  );
}

/** 我的客户(只读,不含积分等敏感数据) */
export function getMyCustomers(): Promise<ApiResponse<DistributorCustomer[]>> {
  return http.request<ApiResponse<DistributorCustomer[]>>(
    "get",
    "/distributor/my-customers"
  );
}

/** 分销商自助新增客户(自动绑定到当前分销商),返回临时密码 */
export function createMyCustomer(data: {
  username: string;
  email: string;
  password: string;
}): Promise<
  ApiResponse<{ customer: DistributorCustomer; tempPassword: string }>
> {
  return http.request<
    ApiResponse<{ customer: DistributorCustomer; tempPassword: string }>
  >("post", "/distributor/customers", { data });
}

/** 当前公开佣金 */
export function getMyCommission(): Promise<
  ApiResponse<DistributorCommission[]>
> {
  return http.request<ApiResponse<DistributorCommission[]>>(
    "get",
    "/distributor/my-commission"
  );
}

/** 待结算与预计金额 */
export function getPendingSettlement(): Promise<
  ApiResponse<PendingSettlementResult>
> {
  return http.request<ApiResponse<PendingSettlementResult>>(
    "get",
    "/distributor/pending-settlement"
  );
}

/** 结算记录列表 */
export function getSettlements(): Promise<ApiResponse<SettlementSummary[]>> {
  return http.request<ApiResponse<SettlementSummary[]>>(
    "get",
    "/distributor/settlements"
  );
}

/** 结算详情(含任务明细) */
export function getSettlementDetail(
  id: string
): Promise<ApiResponse<Settlement | null>> {
  return http.request<ApiResponse<Settlement | null>>(
    "get",
    `/distributor/settlements/${id}`
  );
}
