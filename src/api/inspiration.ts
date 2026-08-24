/**
 * 灵感社区 API(Http)：C 端申请审核 + 管理员直接推荐
 * 与后端 /admin/inspiration 系列接口对接：
 * - GET    /admin/inspiration/applications          审核列表(SUPER/STAFF 均可看, inspiration:view)
 * - PUT    /admin/inspiration/applications/:id/approve|reject  审核通过/拒绝(inspiration:review)
 * - PUT    /admin/inspiration/applications/:id/feature         精选切换(inspiration:feature)
 * - DELETE /admin/inspiration/applications/:id                 取消推荐/删除记录(inspiration:review)
 * - POST   /admin/inspiration/recommend             任务页「推荐」直接进社区(inspiration:review)
 */
import { http } from "@/utils/http";
import type {
  InspirationItem,
  InspirationSourceType,
  InspirationStatus
} from "@/types/inspiration";
import type { ApiResponse, PageResult } from "@/types/business";

export interface InspirationApplicationsQuery {
  page?: number;
  pageSize?: number;
  /** 状态过滤(all / pending / approved / rejected),缺省 all */
  status?: InspirationStatus | "all";
  /** 内容类型过滤(all / image / video) */
  sourceType?: InspirationSourceType | "all";
  /** 关键词:提示词或作者名模糊 */
  keyword?: string;
  /** 申请时间范围 [start, end] */
  createdAtRange?: string[];
}

/** 审核申请列表(SUPER / STAFF 均可查看) */
export function getInspirationApplications(
  params: InspirationApplicationsQuery = {}
): Promise<ApiResponse<PageResult<InspirationItem>>> {
  return http.request<ApiResponse<PageResult<InspirationItem>>>(
    "get",
    "/admin/inspiration/applications",
    { params }
  );
}

/** 审核通过(可选同时设为精选) */
export function approveInspiration(
  id: string,
  isFeatured?: boolean
): Promise<
  ApiResponse<{ id: string; status: "approved"; isFeatured: boolean }>
> {
  return http.request<
    ApiResponse<{ id: string; status: "approved"; isFeatured: boolean }>
  >("put", `/admin/inspiration/applications/${id}/approve`, {
    data: isFeatured === undefined ? {} : { isFeatured }
  });
}

/** 审核拒绝(可选填原因) */
export function rejectInspiration(
  id: string,
  reason?: string
): Promise<
  ApiResponse<{ id: string; status: "rejected"; rejectReason: string }>
> {
  return http.request<
    ApiResponse<{ id: string; status: "rejected"; rejectReason: string }>
  >("put", `/admin/inspiration/applications/${id}/reject`, {
    data: reason ? { reason } : {}
  });
}

/** 精选 / 取消精选(isFeatured 缺省则 toggle) */
export function setInspirationFeatured(
  id: string,
  isFeatured?: boolean
): Promise<ApiResponse<{ id: string; isFeatured: boolean }>> {
  return http.request<ApiResponse<{ id: string; isFeatured: boolean }>>(
    "put",
    `/admin/inspiration/applications/${id}/feature`,
    { data: isFeatured === undefined ? {} : { isFeatured } }
  );
}

/** 删除记录(已拒绝 tab)/ 取消推荐(已通过 tab) */
export function removeInspiration(
  id: string
): Promise<ApiResponse<{ id: string }>> {
  return http.request<ApiResponse<{ id: string }>>(
    "delete",
    `/admin/inspiration/applications/${id}`
  );
}

/** 任务页「推荐」按钮:管理员直接推荐成功内容进社区(立即 approved,跳过审核) */
export function recommendInspiration(data: {
  sourceType: InspirationSourceType;
  sourceId: string;
}): Promise<
  ApiResponse<{ id: string; status: "approved"; sortOrder: number }>
> {
  return http.request<
    ApiResponse<{ id: string; status: "approved"; sortOrder: number }>
  >("post", "/admin/inspiration/recommend", { data });
}
