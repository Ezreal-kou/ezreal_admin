/**
 * 灵感社区类型(数据源:后端 /admin/inspiration,集合 inspiration_recommendations)
 * 审核列表卡片(adminCard)扁平结构:申请时快照字段直接读,status 区分待审核/已通过/已拒绝
 */

/** 内容来源类型:图片任务 / 视频任务 */
export type InspirationSourceType = "image" | "video";

/** 审核状态:pending 待审核 / approved 已通过(进社区) / rejected 已拒绝 */
export type InspirationStatus = "pending" | "approved" | "rejected";

/** 灵感社区审核列表项(后台 adminCard,与后端一一对应) */
export interface InspirationItem {
  id: string;
  sourceType: InspirationSourceType;
  sourceId: string;
  /** 申请人(C 端 c_users._id;管理员直接推荐为空字符串) */
  applicantId: string;
  /** 提示词(申请时快照) */
  prompt: string;
  /** 图片 URL 数组(/api/image-files/<fileId>,data:/http(s) 直传) */
  images: string[];
  /** 视频播放地址(/api/inspiration/video/<taskId>,仅 approved 可播) */
  videoUrl: string;
  /** 模型展示名(申请时快照) */
  modelDisplayName: string;
  /** 画幅比例 */
  aspectRatio: string;
  /** 作者名(申请人昵称) */
  authorName: string;
  /** 审核状态 */
  status: InspirationStatus;
  isFeatured: boolean;
  sortOrder: number;
  /** 拒绝原因(未拒绝为空字符串) */
  rejectReason: string;
  /** 审核时间(未审核为 null) */
  reviewedAt: string | null;
  /** 申请时间 */
  createdAt: string;
}
