/**
 * 视频任务运维 API(Http)
 * 与后端 /admin/tasks 系列接口对接，函数签名与 Mock 版保持一致（视图零改动）
 */
import { http } from "@/utils/http";
import type { GenerationStatus } from "@/types/business";
import type { QueueHealth, VideoTask, VideoTaskDetail } from "@/types/admin";
import type { ApiResponse, PageResult } from "@/types/business";
import type { ImageTask, ImageTaskDetail } from "@/types/image-task";

export interface TaskQueryParams {
  page?: number;
  pageSize?: number;
  /** 任务 ID */
  id?: string;
  /** 客户 ID */
  customerId?: string;
  /** 生成状态多选 */
  status?: string[];
  /** 提交状态多选 */
  submissionStatus?: string[];
  /** 资产状态多选 */
  assetStatus?: string[];
  /** 创建时间范围 [start, end] */
  createdAtRange?: [string, string] | null;
}

/** 任务列表(多选状态过滤 + 分页) */
export function getTasks(
  params: TaskQueryParams = {}
): Promise<ApiResponse<PageResult<VideoTask>>> {
  return http.request<ApiResponse<PageResult<VideoTask>>>(
    "get",
    "/admin/tasks",
    { params }
  );
}

/** 任务详情 */
export function getTaskDetail(
  id: string
): Promise<ApiResponse<VideoTaskDetail | null>> {
  return http.request<ApiResponse<VideoTaskDetail | null>>(
    "get",
    `/admin/tasks/${id}`
  );
}

/** 队列健康状态 */
export function getQueueHealth(): Promise<ApiResponse<QueueHealth>> {
  return http.request<ApiResponse<QueueHealth>>(
    "get",
    "/admin/tasks/queue-health"
  );
}

/** 重试下载(仅 assetStatus = DOWNLOAD_FAILED 可用) */
export function retryDownload(
  id: string
): Promise<ApiResponse<VideoTaskDetail>> {
  return http.request<ApiResponse<VideoTaskDetail>>(
    "put",
    `/admin/tasks/${id}/retry-download`
  );
}

/** 人工标记任务状态(运维,仅 SUPER_ADMIN) */
export function markTask(
  id: string,
  data: { status: GenerationStatus; remark?: string }
): Promise<ApiResponse<VideoTaskDetail>> {
  return http.request<ApiResponse<VideoTaskDetail>>(
    "put",
    `/admin/tasks/${id}/mark`,
    { data }
  );
}

/* ================= 图片任务运维(与视频任务独立,后端 /admin/image-tasks) ================= */

export interface ImageTaskQueryParams {
  page?: number;
  pageSize?: number;
  /** 任务 ID(记录 _id)模糊 */
  id?: string;
  /** 客户名模糊(B 端用户名 + C 端昵称兜底) */
  customerName?: string;
  /** 生成状态多选(小写真实态,兼容大写别名) */
  generationStatus?: string[];
  /** 创建时间范围 [start, end] */
  createdAtRange?: [string, string] | null;
}

/** 图片任务列表(多选状态过滤 + 分页) */
export function getImageTasks(
  params: ImageTaskQueryParams = {}
): Promise<ApiResponse<PageResult<ImageTask>>> {
  return http.request<ApiResponse<PageResult<ImageTask>>>(
    "get",
    "/admin/image-tasks",
    {
      params
    }
  );
}

/** 图片任务详情(不存在返回 code 非 200) */
export function getImageTaskDetail(
  id: string
): Promise<ApiResponse<ImageTaskDetail | null>> {
  return http.request<ApiResponse<ImageTaskDetail | null>>(
    "get",
    `/admin/image-tasks/${id}`
  );
}

/** 人工标记图片任务为最终状态(仅 SUPER_ADMIN) */
export function markImageTask(
  id: string,
  data: { status: "SUCCEEDED" | "FAILED"; remark?: string }
): Promise<ApiResponse<ImageTaskDetail>> {
  return http.request<ApiResponse<ImageTaskDetail>>(
    "post",
    `/admin/image-tasks/${id}/mark`,
    {
      data
    }
  );
}
