/**
 * 视频模型管理 API(Http)
 * modelCode / provider 一旦创建不可修改(编辑时灰显)
 * 与后端 /admin/models 系列接口对接，函数签名与 Mock 版保持一致（视图零改动）
 */
import { http } from "@/utils/http";
import type { VideoModel, VideoProviderOption } from "@/types/admin";
import type { ApiResponse, PageResult } from "@/types/business";

export interface ModelQueryParams {
  page?: number;
  pageSize?: number;
  displayName?: string;
  /** 类型筛选:video / image */
  type?: string;
  isEnabled?: string;
}

export interface VideoModelInput {
  /** 模型类型:默认 video;image 为图像模型 */
  type?: "video" | "image";
  displayName: string;
  provider: string;
  modelCode: string;
  /** 仅视频模型;图像模型不传 */
  minSeconds?: number;
  maxSeconds?: number;
  supportedAspectRatios: string[];
  /** 图像模型质量档 */
  supportedQuality?: string[];
  /** 视频模型每秒消耗积分(1-100,默认5;存量按秒计费回退用) */
  pointsPerSecond?: number;
  /** 计费模式:fixed=固定积分按 SHORT/LONG 分档;per_second=按秒×单价(默认 fixed) */
  pricingType?: "fixed" | "per_second";
  /** 图片单张 / 视频 SHORT 桶价格(积分;per_second 模式不传) */
  shortPrice?: number;
  /** 视频 LONG 桶价格(积分;仅 fixed 模式,图片忽略) */
  longPrice?: number;
  /** 每秒价格(积分;仅 per_second 模式) */
  pricePerSecond?: number;
  /** 长短视频分界秒数(默认 40,仅 fixed 模式) */
  thresholdSeconds?: number;
  supportsTextInput?: boolean;
  supportsImageInput?: boolean;
}

/** 模型列表 */
export function getModels(
  params: ModelQueryParams = {}
): Promise<ApiResponse<PageResult<VideoModel>>> {
  return http.request<ApiResponse<PageResult<VideoModel>>>(
    "get",
    "/admin/models",
    { params }
  );
}

/** 模型下拉选项(带 type + 计费模式,定价页据此过滤图像模型/切换一键统一表单) */
export function getModelOptions(): Promise<
  ApiResponse<
    Array<{
      id: string;
      displayName: string;
      type: "video" | "image";
      pricingType?: "fixed" | "per_second";
    }>
  >
> {
  return http.request<
    ApiResponse<
      Array<{
        id: string;
        displayName: string;
        type: "video" | "image";
        pricingType?: "fixed" | "per_second";
      }>
    >
  >("get", "/admin/models/options");
}

/** Provider 能力选项(新增模型时选择,用于校验 maxSeconds ≤ Provider 能力) */
export function getProviderOptions(): Promise<
  ApiResponse<VideoProviderOption[]>
> {
  return http.request<ApiResponse<VideoProviderOption[]>>(
    "get",
    "/admin/models/provider-options"
  );
}

/** 新增模型 */
export function createModel(
  data: VideoModelInput
): Promise<ApiResponse<VideoModel>> {
  return http.request<ApiResponse<VideoModel>>("post", "/admin/models", {
    data
  });
}

/** 编辑模型(displayName / maxSeconds / supportedAspectRatios / supportedQuality / pointsPerSecond / 计费模式与价格 / supportsTextInput / supportsImageInput / isEnabled;modelCode、provider、type 不可改) */
export function updateModel(
  id: string,
  data: Partial<
    Pick<
      VideoModel,
      | "displayName"
      | "maxSeconds"
      | "supportedAspectRatios"
      | "supportedQuality"
      | "pointsPerSecond"
      | "pricingType"
      | "shortPrice"
      | "longPrice"
      | "pricePerSecond"
      | "thresholdSeconds"
      | "supportsTextInput"
      | "supportsImageInput"
      | "isEnabled"
    >
  >
): Promise<ApiResponse<VideoModel>> {
  return http.request<ApiResponse<VideoModel>>("put", `/admin/models/${id}`, {
    data
  });
}

/** 启用 / 停用模型 */
export function toggleModelStatus(
  id: string
): Promise<ApiResponse<VideoModel>> {
  return http.request<ApiResponse<VideoModel>>(
    "put",
    `/admin/models/${id}/toggle`
  );
}

/** 设为默认模型(唯一) */
export function setDefaultModel(id: string): Promise<ApiResponse<VideoModel>> {
  return http.request<ApiResponse<VideoModel>>(
    "put",
    `/admin/models/${id}/set-default`
  );
}

/** 复制模型:基于现有模型创建新模型,displayName 需唯一(权限 model:create) */
export function copyModel(
  id: string,
  newDisplayName: string
): Promise<ApiResponse<VideoModel>> {
  return http.request<ApiResponse<VideoModel>>(
    "post",
    `/admin/models/${id}/copy`,
    { data: { displayName: newDisplayName } }
  );
}
