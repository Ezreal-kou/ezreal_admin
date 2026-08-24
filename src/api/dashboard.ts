/**
 * 管理首页 API(Http)
 * 与后端 /admin/dashboard 系列接口对接，函数签名与 Mock 版保持一致（视图零改动）
 */
import { http } from "@/utils/http";
import type {
  DashboardStats,
  HealthStatus,
  TaskStatusDistribution,
  TaskTrend,
  VideoTask
} from "@/types/admin";
import type { ApiResponse } from "@/types/business";
import type { PointsTrendData } from "@/types/dashboard";

/** 顶部统计卡片数据 */
export function getAdminDashboardStats(): Promise<ApiResponse<DashboardStats>> {
  return http.request<ApiResponse<DashboardStats>>(
    "get",
    "/admin/dashboard/stats"
  );
}

/** 近 7 天任务趋势(折线图) */
export function getTaskTrend(): Promise<ApiResponse<TaskTrend>> {
  return http.request<ApiResponse<TaskTrend>>(
    "get",
    "/admin/dashboard/task-trend"
  );
}

/** 任务状态分布(饼图) */
export function getTaskStatusDistribution(): Promise<
  ApiResponse<TaskStatusDistribution>
> {
  return http.request<ApiResponse<TaskStatusDistribution>>(
    "get",
    "/admin/dashboard/status-distribution"
  );
}

/** 积分趋势(近 N 天每日充值/消耗折线图) */
export function getPointsTrend(params: {
  days?: number;
}): Promise<ApiResponse<PointsTrendData>> {
  return http.request<ApiResponse<PointsTrendData>>(
    "get",
    "/admin/dashboard/points-trend",
    { params }
  );
}

/** Worker / DB / Redis 健康状态 */
export function getHealthStatus(): Promise<ApiResponse<HealthStatus>> {
  return http.request<ApiResponse<HealthStatus>>(
    "get",
    "/admin/dashboard/health"
  );
}

/** 最近异常任务(生成失败 / 下载失败 / 过期 / 提交失败或未知) */
export function getAbnormalTasks(limit = 5): Promise<ApiResponse<VideoTask[]>> {
  return http.request<ApiResponse<VideoTask[]>>(
    "get",
    "/admin/dashboard/abnormal-tasks",
    { params: { limit } }
  );
}
