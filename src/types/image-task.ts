/**
 * 图片任务运维类型(数据源:后端 /admin/image-tasks,读取 c_generation_records 中 type=image 的记录)
 * generationStatus 为图片任务真实状态(running/completed/failed/stopped),与视频任务的
 * PENDING/QUEUED/RUNNING/SUCCEEDED/FAILED 枚举不同;列表筛选时后端兼容大写别名。
 */

/** 图片任务生成状态(后端 c_generation_tasks.status) */
export type ImageGenerationStatus =
  "running" | "completed" | "failed" | "stopped";

/** 图片任务资产状态 */
export type ImageAssetStatus =
  "READY" | "COMPLETED" | "FAILED" | "STOPPED" | "GENERATING";

/** 图片任务列表项 */
export interface ImageTask {
  id: string;
  customerId: string;
  customerName: string;
  modelId: string;
  modelKey: string;
  modelDisplayName: string;
  aspectRatio: string | null;
  quality: string | null;
  count: number;
  generationStatus: ImageGenerationStatus;
  assetStatus: ImageAssetStatus;
  progress: number;
  prompt: string;
  images: string[];
  /** 积分单价快照(冻结/消费) */
  billingPower: number;
  errorMessage: string | null;
  remark: string;
  createdAt: string;
  updatedAt: string;
  /** 是否已推荐到灵感社区 */
  recommended?: boolean;
}

/** 图片任务详情(列表项 + 详情字段) */
export interface ImageTaskDetail extends ImageTask {
  outputs: Array<Record<string, unknown>>;
  points: Record<string, unknown> | null;
  price: number;
  lifecycleKey: string;
  provider: string;
  modelLabel: string;
  referenceImages: string[];
  error: string;
  content: string;
  traceId: string;
}

/** 状态 → 中文/颜色映射 */
export const IMAGE_STATUS_LABEL: Record<ImageGenerationStatus, string> = {
  running: "生成中",
  completed: "成功",
  failed: "失败",
  stopped: "已停止"
};

export const IMAGE_STATUS_TAG: Record<
  ImageGenerationStatus,
  "success" | "danger" | "warning" | "info" | "primary"
> = {
  running: "warning",
  completed: "success",
  failed: "danger",
  stopped: "info"
};

export const IMAGE_ASSET_STATUS_LABEL: Record<ImageAssetStatus, string> = {
  READY: "已就绪",
  COMPLETED: "已完成",
  FAILED: "失败",
  STOPPED: "已停止",
  GENERATING: "生成中"
};

export const IMAGE_ASSET_STATUS_TAG: Record<
  ImageAssetStatus,
  "success" | "danger" | "warning" | "info" | "primary"
> = {
  READY: "success",
  COMPLETED: "success",
  FAILED: "danger",
  STOPPED: "info",
  GENERATING: "warning"
};

/** 生成状态下拉选项(后端兼容大写别名,此处直接用真实小写态) */
export const IMAGE_STATUS_OPTIONS = [
  { label: IMAGE_STATUS_LABEL.running, value: "running" },
  { label: IMAGE_STATUS_LABEL.completed, value: "completed" },
  { label: IMAGE_STATUS_LABEL.failed, value: "failed" },
  { label: IMAGE_STATUS_LABEL.stopped, value: "stopped" }
];
