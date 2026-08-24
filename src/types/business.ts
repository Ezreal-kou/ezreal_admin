/**
 * 通用业务类型:API 响应结构、分页、搜索项配置、领域枚举
 * 枚举取值对齐《大狗AI工作台项目结构与项目文档》第 21~24 节(大写枚举)
 */

/** 统一的 API 返回结构 */
export interface ApiResponse<T = any> {
  code: number;
  data: T;
  message: string;
}

/** 分页请求参数 */
export interface PageParams {
  page: number;
  pageSize: number;
}

/** 分页返回结构 */
export interface PageResult<T> {
  list: T[];
  total: number;
}

/** BusinessSearch 查询项配置 */
export interface BusinessSearchItem {
  /** 表单字段名 */
  prop: string;
  /** 标签文字 */
  label: string;
  /** 控件类型:输入框 / 单选 / 多选 / 日期范围 */
  type?: "input" | "select" | "multi-select" | "date-range";
  placeholder?: string;
  options?: Array<{ label: string; value: any }>;
  /** 是否可清除,默认 true */
  clearable?: boolean;
  /** el-col 栅格宽度(1~24),默认 6 */
  span?: number;
  /** 日期范围 value 格式,默认 "YYYY-MM-DD HH:mm:ss" */
  valueFormat?: string;
}

/** 视频时长桶 */
export type DurationBucket = "SHORT" | "LONG";

/** 视频任务生成状态 */
export type GenerationStatus =
  "PENDING" | "QUEUED" | "RUNNING" | "SUCCEEDED" | "FAILED";

/** Provider 提交状态 */
export type SubmissionStatus =
  | "NOT_SUBMITTED"
  | "SUBMITTING"
  | "SUBMITTED"
  | "SUBMISSION_FAILED"
  | "SUBMISSION_UNKNOWN";

/** 视频资产状态 */
export type AssetStatus =
  "DOWNLOAD_PENDING" | "DOWNLOADING" | "READY" | "DOWNLOAD_FAILED" | "EXPIRED";

/** 队列投递状态 */
export type QueueDeliveryStatus =
  "PENDING" | "ENQUEUED" | "RECEIVED" | "FAILED";

/** 积分流水类型 */
export type LedgerType =
  | "RECHARGE"
  | "FREEZE"
  | "UNFREEZE"
  | "CONSUME"
  | "REFUND"
  | "MANUAL_ADJUSTMENT";

/** 结算状态 */
export type SettlementStatus = "CONFIRMED";

/** 状态 → 中文映射 */
export const DURATION_BUCKET_LABEL: Record<DurationBucket, string> = {
  SHORT: "短视频",
  LONG: "长视频"
};

export const GENERATION_STATUS_LABEL: Record<GenerationStatus, string> = {
  PENDING: "待处理",
  QUEUED: "已入队",
  RUNNING: "生成中",
  SUCCEEDED: "成功",
  FAILED: "失败"
};

export const SUBMISSION_STATUS_LABEL: Record<SubmissionStatus, string> = {
  NOT_SUBMITTED: "未提交",
  SUBMITTING: "提交中",
  SUBMITTED: "已提交",
  SUBMISSION_FAILED: "提交失败",
  SUBMISSION_UNKNOWN: "提交结果未知"
};

export const ASSET_STATUS_LABEL: Record<AssetStatus, string> = {
  DOWNLOAD_PENDING: "待下载",
  DOWNLOADING: "下载中",
  READY: "已就绪",
  DOWNLOAD_FAILED: "下载失败",
  EXPIRED: "已过期"
};

export const LEDGER_TYPE_LABEL: Record<LedgerType, string> = {
  RECHARGE: "充值",
  FREEZE: "冻结",
  UNFREEZE: "解冻",
  CONSUME: "消费",
  REFUND: "退款",
  MANUAL_ADJUSTMENT: "人工调整"
};
