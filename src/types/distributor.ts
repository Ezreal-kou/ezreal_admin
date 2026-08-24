/**
 * 分销商工作台业务类型
 * 安全边界:分销商端不得暴露积分、rawCount、私有比例等敏感数据
 */
import type { DurationBucket, SettlementStatus } from "./business";

/** 分销商工作台概览 */
export interface DistributorOverview {
  customerCount: number;
  /** 待结算视频条数 */
  pendingSettlementCount: number;
  /** 待结算图片数(张数口径) */
  pendingImageCount: number;
  recentSettlements: SettlementSummary[];
  /** 当前各模型公开佣金摘要 */
  commissionSummary: DistributorCommission[];
}

/** 分销商名下客户(只读,不含积分等敏感数据) */
export interface DistributorCustomer {
  id: string;
  username: string;
  email: string;
  isActive: boolean;
  createdAt: string;
}

/** 分销商当前公开佣金 */
export interface DistributorCommission {
  modelId: string;
  modelDisplayName: string;
  /** 长视频佣金(分) */
  longCommissionFen: number;
  /** 短视频佣金(分,按折扣折算后的最终值) */
  shortCommissionFen: number;
  effectiveAt: string;
}

/** 待结算任务(视频 + 图片) */
export interface PendingSettlementTask {
  taskId: string;
  /** VIDEO=按条, IMAGE=按张 */
  kind?: "VIDEO" | "IMAGE";
  modelDisplayNameSnapshot: string;
  /** 仅视频任务有;图片任务为空 */
  durationBucket?: DurationBucket;
  /** 生成张数(视频恒为 1;图片 = countSnapshot) */
  count?: number;
  /** 单位佣金(分,已按公开佣金+折扣折算,不返回 rawCount/私有比例);图片为每张佣金 */
  unitCommissionFen: number;
  createdAt: string;
}

/** 待结算汇总 */
export interface PendingSettlementResult {
  list: PendingSettlementTask[];
  /** 待结算任务数 */
  pendingCount: number;
  /** 预计结算金额(元,两位小数) */
  estimatedAmount: number;
}

/** 结算记录摘要 */
export interface SettlementSummary {
  id: string;
  /** 所属分销商(管理端过滤用,分销商端不可见) */
  distributorId?: string;
  distributorName?: string;
  confirmedAt: string;
  /** 折算后视频数 */
  adjustedVideoCount: number;
  /** 折算后图片数 */
  adjustedImageCount?: number;
  /** 结算金额(分) */
  settlementAmountFen: number;
  status: SettlementStatus;
}

/** 结算记录(含明细) */
export interface Settlement extends SettlementSummary {
  items: SettlementItem[];
}

/** 结算明细项 */
export interface SettlementItem {
  id: string;
  /** VIDEO / IMAGE */
  kind?: "VIDEO" | "IMAGE";
  modelDisplayName: string;
  /** 仅视频项有;图片项为空 */
  durationBucket?: DurationBucket;
  /** 折算后数量 */
  count: number;
  /** 小计(分) */
  subtotalFen: number;
}
