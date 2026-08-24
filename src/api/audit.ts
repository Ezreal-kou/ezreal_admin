/**
 * 审计日志 API(Http) —— 只读
 * 与后端 /admin/audit 接口对接，函数签名与 Mock 版保持一致（视图零改动）
 */
import { http } from "@/utils/http";
import type { AuditLog } from "@/types/admin";
import type { ApiResponse, PageResult } from "@/types/business";

export interface AuditQueryParams {
  page?: number;
  pageSize?: number;
  /** 操作人用户名 */
  operatorName?: string;
  /** 操作类型 */
  operationType?: string;
  /** 时间范围 [start, end] */
  createdAtRange?: [string, string] | null;
}

/** 审计日志列表(只读) */
export function getAuditLogs(
  params: AuditQueryParams = {}
): Promise<ApiResponse<PageResult<AuditLog>>> {
  return http.request<ApiResponse<PageResult<AuditLog>>>(
    "get",
    "/admin/audit",
    { params }
  );
}
