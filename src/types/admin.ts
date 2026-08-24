/**
 * 管理后台业务类型:客户 / 分销商 / 视频模型 / 价格 / 佣金 / 私有比例 / 任务 / 审计
 * 字段对齐《大狗AI工作台项目结构与项目文档》第 21~24 节
 */
import type {
  AssetStatus,
  DurationBucket,
  GenerationStatus,
  LedgerType,
  QueueDeliveryStatus,
  SubmissionStatus
} from "./business";

/** 客户 */
export interface Customer {
  id: string;
  username: string;
  email: string;
  role: "CUSTOMER";
  /** 可用积分 */
  availablePoints: number;
  frozenPoints: number;
  distributorId: string | null;
  distributorName: string | null;
  isActive: boolean;
  createdAt: string;
}

/** 客户积分流水 */
export interface CustomerPointRecord {
  id: string;
  /** 所属客户 */
  customerId: string;
  type: LedgerType;
  /** 带符号的数量(正为加,负为减) */
  amountPoints: number;
  balanceAfterPoints: number;
  reason: string;
  createdAt: string;
}

/** 分销商 */
export interface Distributor {
  id: string;
  username: string;
  email: string;
  isActive: boolean;
  customerCount: number;
  /** 待结算(已完成未结算)生图任务数 */
  imageTaskCount: number;
  /** 待结算(已完成未结算)视频任务数 */
  videoTaskCount: number;
  createdAt: string;
}

/** 模型类型 */
export type ModelKind = "video" | "image";

/** 视频模型(图像模型共用,type 判别;图像模型秒数字段为 0) */
export interface VideoModel {
  id: string;
  /** 模型类型:video(默认,存量兼容) / image */
  type?: ModelKind;
  displayName: string;
  modelCode: string;
  provider: string;
  minSeconds: number;
  maxSeconds: number;
  /** Provider 能力上限,用于 maxSeconds 校验 */
  providerMinSeconds: number;
  providerMaxSeconds: number;
  supportedAspectRatios: string[];
  /** 图像模型质量档(如 ['2K','4K'];视频模型为空) */
  supportedQuality?: string[];
  /** 视频模型每秒消耗积分(1-100,默认5;图像模型为空;存量按秒计费回退用) */
  pointsPerSecond?: number;
  /** 计费模式:fixed=固定积分按 SHORT/LONG 分档;per_second=按秒×单价 */
  pricingType?: "fixed" | "per_second";
  /** 系统默认价格:短时长/SHORT 桶价格(积分;图像模型为单张价,固定单张) */
  shortPrice?: number;
  /** 系统默认价格:长时长/LONG 桶价格(积分,仅视频;图像模型为 0) */
  longPrice?: number;
  /** 每秒价格(积分,仅 per_second 模式) */
  pricePerSecond?: number;
  /** 长短视频分界秒数(默认 40,仅 fixed 模式生效) */
  thresholdSeconds?: number;
  /** 是否支持文生视频 */
  supportsTextInput: boolean;
  /** 是否支持图生视频(seedance2.0 等需开启) */
  supportsImageInput: boolean;
  isDefault: boolean;
  isEnabled: boolean;
  createdAt: string;
}

/** Provider 下拉项(带能力范围) */
export interface VideoProviderOption {
  provider: string;
  providerLabel: string;
  modelCode: string;
  modelCodeLabel: string;
  minSeconds: number;
  maxSeconds: number;
}

/** 全局默认价格(后台设置,积分存储;前端换算为元展示) */
export interface ModelDefaultPrices {
  /** 图片默认单张价格(积分) */
  imagePrice: number;
  /** 视频默认计费模式 */
  videoPricingType: "fixed" | "per_second";
  /** 视频默认固定-短视频价(积分) */
  videoShortPrice: number;
  /** 视频默认固定-长视频价(积分) */
  videoLongPrice: number;
  /** 视频默认每秒价格(积分) */
  videoPerSecond: number;
  /** 长短视频分界秒数 */
  thresholdSeconds: number;
}

/** 系统默认客户价格(透视结构:模型 × {shortPrice, longPrice}) */
export interface CustomerDefaultPrice {
  modelId: string;
  modelDisplayName: string;
  /** 模型类型:image 时 shortPrice 即「单张价」;存量兼容可缺省(视为视频) */
  type?: ModelKind;
  /** SHORT 时长桶价格 / 图像单张价(积分) */
  shortPrice: number;
  /** LONG 时长桶价格(图像模型为 0) */
  longPrice: number;
  effectiveAt: string;
}

/** 客户专属覆盖价格 */
export interface CustomerPriceOverride {
  id: string;
  customerId: string;
  customerName: string;
  modelId: string;
  modelDisplayName: string;
  durationBucket: DurationBucket;
  points: number;
  effectiveAt: string;
}

/** 分销商公开佣金规则 */
export interface CommissionRule {
  id: string;
  distributorId: string;
  distributorName: string;
  modelId: string;
  modelDisplayName: string;
  /** video=按条(长/短视频), image=按张 */
  type?: "video" | "image";
  /** 长视频佣金(分) 或 图像每张佣金(分) */
  longCommissionFen: number;
  /** 短视频折扣(bps,万分之一);图像模型不适用 */
  shortDiscountBps: number;
  effectiveAt: string;
}

/** 分销商私有结算比例 */
export interface PrivateRate {
  id: string;
  distributorId: string;
  distributorName: string;
  modelId: string;
  modelDisplayName: string;
  /** video=按条, image=按张 */
  type?: "video" | "image";
  /** 私有结算比例(0~100 百分比) */
  privateRatePercent: number;
  effectiveAt: string;
}

/** 视频任务(列表项) */
export interface VideoTask {
  id: string;
  customerId: string;
  customerName: string;
  modelId: string;
  /** 模型显示名快照(下单时固化) */
  modelDisplayNameSnapshot: string;
  seconds: number;
  aspectRatio: string;
  /** 生成状态 */
  generationStatus: GenerationStatus;
  /** Provider 提交状态 */
  submissionStatus: SubmissionStatus;
  /** 资产状态 */
  assetStatus: AssetStatus;
  durationBucket: DurationBucket;
  progress: number;
  providerTaskId: string | null;
  errorMessage: string | null;
  createdAt: string;
  /** 是否已推荐到灵感社区 */
  recommended?: boolean;
}

/** 视频任务详情 */
export interface VideoTaskDetail extends VideoTask {
  prompt: string;
  providerError: string | null;
  downloadError: string | null;
  queueDeliveryStatus: QueueDeliveryStatus;
  downloadAttempts: number;
  providerSubmittedAt: string | null;
  /** 快照字段 */
  customerPointsSnapshot: number;
  commissionBaseFenSnapshot: number;
  shortDiscountBpsSnapshot: number;
  privateSettlementRateBpsSnapshot: number;
  traceId: string;
  settledAt: string | null;
}

/** 队列健康状态 */
export interface QueueHealth {
  availableWorkers: number;
  queueLength: number;
  processingCount: number;
  delayedCount: number;
}

/** 审计日志 */
export interface AuditLog {
  id: string;
  /** 操作人用户名 */
  operatorName: string;
  role: string;
  /** 操作类型 */
  operationType: string;
  targetType: string;
  targetId: string;
  /** 已脱敏详情 */
  detail: string;
  ipAddress: string;
  createdAt: string;
}

/** 管理首页统计 */
export interface DashboardStats {
  totalCustomers: number;
  totalDistributors: number;
  /** 今日任务数 */
  todayTasks: number;
  /** 待结算任务数 */
  pendingSettlementTasks: number;
  /** 异常任务数(失败/下载失败等) */
  abnormalTasks: number;
}

/** 任务趋势(折线图) */
export interface TaskTrend {
  dates: string[];
  counts: number[];
}

/** 任务状态分布(饼图) */
export interface TaskStatusDistribution {
  labels: string[];
  values: number[];
}

/** 系统健康状态 */
export interface HealthStatus {
  workerHealthy: boolean;
  dbHealthy: boolean;
  redisHealthy: boolean;
  /** 59AIAPI 上游连通状态(后端提供才展示) */
  upstream59aiHealthy?: boolean;
}
