/** 积分趋势：近 N 天每日充值/消耗积分（折线图） */
export interface PointsTrendData {
  /** 日期标签（MM-DD 格式） */
  dates: string[];
  /** 对应日期的充值总积分（RECHARGE + 正向 MANUAL_ADJUSTMENT + CHECKIN） */
  recharge: number[];
  /** 对应日期的消耗总积分（CONSUME + 负向 MANUAL_ADJUSTMENT，绝对值） */
  consumption: number[];
}
