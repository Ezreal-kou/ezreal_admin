/**
 * Mock 基础设施:模拟延迟 / 统一响应结构 / 分页 / ID / 随机工具
 * 页面只依赖 src/api/*.ts,更换真实后端时替换 API 内部实现即可
 */
import { cloneDeep } from "@pureadmin/utils";
import type { ApiResponse, PageResult } from "@/types/business";

/** 模拟网络延迟后返回统一响应结构 */
export function mockSuccess<T>(data: T, delay = 300): Promise<ApiResponse<T>> {
  return new Promise(resolve => {
    setTimeout(() => {
      resolve({ code: 200, data, message: "success" });
    }, delay);
  });
}

/** 模拟失败响应 */
export function mockFailure<T = null>(
  message = "操作失败",
  code = 500
): Promise<ApiResponse<T>> {
  return new Promise(resolve => {
    setTimeout(() => {
      resolve({ code, data: null as unknown as T, message });
    }, 200);
  });
}

/** 内存分页 */
export function paginate<T>(
  list: T[],
  page: number,
  pageSize: number
): PageResult<T> {
  const total = list.length;
  const start = (page - 1) * pageSize;
  return {
    list: cloneDeep(list.slice(start, start + pageSize)),
    total
  };
}

/** 生成自增 ID */
let seq = 0;
export function genId(prefix: string): string {
  seq += 1;
  return `${prefix}_${seq}`;
}

/** 随机整数 [min, max] */
export function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/** 随机取数组元素 */
export function randomOf<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/** n 天前的日期时间字符串 */
export function daysAgo(n: number, withTime = true): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return formatDateTime(d, withTime);
}

/** 日期时间格式化 */
export function formatDateTime(d: Date, withTime = true): string {
  const pad = (v: number) => String(v).padStart(2, "0");
  const date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  if (!withTime) return date;
  return `${date} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/** 分钟数之前的日期时间 */
export function minutesAgo(m: number): string {
  const d = new Date(Date.now() - m * 60 * 1000);
  return formatDateTime(d);
}

/** 生成邮箱(脱敏展示用) */
export function maskEmail(email: string): string {
  const [name, domain] = email.split("@");
  if (!domain) return email;
  const masked = name.length <= 2 ? name[0] + "*" : name.slice(0, 2) + "***";
  return `${masked}@${domain}`;
}
