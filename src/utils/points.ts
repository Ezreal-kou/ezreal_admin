/**
 * 价格/积分换算工具
 * 唯一换算点：前端后台展示「价格（元）」，后端存储与计算仍为「积分」
 * 固定换算：1元 = 100积分（即 1 积分 = 0.01 元）
 */
export const POINTS_PER_YUAN = 100;

/** 元 → 积分（四舍五入取整） */
export function yuanToPoints(yuan?: number | null): number {
  return Math.round(Number(yuan ?? 0) * POINTS_PER_YUAN);
}

/** 积分 → 元（保留小数，展示时按需 toFixed） */
export function pointsToYuan(points?: number | null): number {
  return Number(points ?? 0) / POINTS_PER_YUAN;
}
