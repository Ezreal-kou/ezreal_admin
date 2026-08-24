/**
 * Mock 种子数据(会话内可变,增删改在内存生效)
 * 字段与枚举对齐《大狗AI工作台项目结构与项目文档》第 21~24 节
 * 数据量:客户 30+ / 分销商 10 / 模型 4 / 任务 50+ / 结算 ~30(每分销商 ≥3) / 审计 50+
 */
import type {
  AssetStatus,
  DurationBucket,
  GenerationStatus,
  SubmissionStatus
} from "@/types/business";
import type {
  AuditLog,
  CommissionRule,
  Customer,
  CustomerDefaultPrice,
  CustomerPointRecord,
  CustomerPriceOverride,
  Distributor,
  PrivateRate,
  VideoModel,
  VideoTaskDetail,
  VideoProviderOption
} from "@/types/admin";
import type { Settlement, SettlementItem } from "@/types/distributor";
import { daysAgo, minutesAgo, randomInt } from "./helpers";

/* ------------------------------ 视频模型 ------------------------------ */

export const models: VideoModel[] = [
  {
    id: "model_1",
    displayName: "SD 2.0 满血",
    modelCode: "seedance2.0",
    provider: "59aiapi",
    minSeconds: 4,
    maxSeconds: 15,
    providerMinSeconds: 4,
    providerMaxSeconds: 15,
    supportedAspectRatios: ["16:9", "9:16", "1:1", "4:3", "3:4", "21:9"],
    supportsTextInput: true,
    supportsImageInput: true,
    isDefault: true,
    isEnabled: true,
    createdAt: daysAgo(60)
  },
  {
    id: "model_2",
    displayName: "豆包·Seedance 1.0 Pro",
    modelCode: "doubao-seedance-1.0-pro",
    provider: "doubao",
    minSeconds: 5,
    maxSeconds: 15,
    providerMinSeconds: 5,
    providerMaxSeconds: 15,
    supportedAspectRatios: ["16:9", "9:16", "1:1"],
    supportsTextInput: true,
    supportsImageInput: false,
    isDefault: false,
    isEnabled: true,
    createdAt: daysAgo(45)
  },
  {
    id: "model_3",
    displayName: "可灵 2.0",
    modelCode: "kling-2.0",
    provider: "kling",
    minSeconds: 4,
    maxSeconds: 10,
    providerMinSeconds: 4,
    providerMaxSeconds: 10,
    supportedAspectRatios: ["16:9", "9:16", "1:1"],
    supportsTextInput: true,
    supportsImageInput: false,
    isDefault: false,
    isEnabled: true,
    createdAt: daysAgo(30)
  },
  {
    id: "model_4",
    displayName: "海螺 AI",
    modelCode: "minimax-hailuo",
    provider: "minimax",
    minSeconds: 4,
    maxSeconds: 10,
    providerMinSeconds: 4,
    providerMaxSeconds: 10,
    supportedAspectRatios: ["16:9", "9:16"],
    supportsTextInput: true,
    supportsImageInput: false,
    isDefault: false,
    isEnabled: false,
    createdAt: daysAgo(20)
  }
];

/** Provider 能力选项(新增/编辑模型时选择) */
export const providerOptions: VideoProviderOption[] = [
  {
    provider: "seedance",
    providerLabel: "Seedance(即梦)",
    modelCode: "seedance2.0",
    modelCodeLabel: "seedance2.0",
    minSeconds: 4,
    maxSeconds: 15
  },
  {
    provider: "seedance",
    providerLabel: "Seedance(即梦)",
    modelCode: "seedance1.5-pro",
    modelCodeLabel: "seedance1.5-pro",
    minSeconds: 4,
    maxSeconds: 15
  },
  {
    provider: "doubao",
    providerLabel: "豆包(火山引擎)",
    modelCode: "doubao-seedance-1.0-pro",
    modelCodeLabel: "doubao-seedance-1.0-pro",
    minSeconds: 5,
    maxSeconds: 15
  },
  {
    provider: "kling",
    providerLabel: "可灵(Kling)",
    modelCode: "kling-2.0",
    modelCodeLabel: "kling-2.0",
    minSeconds: 4,
    maxSeconds: 10
  },
  {
    provider: "kling",
    providerLabel: "可灵(Kling)",
    modelCode: "kling-1.6",
    modelCodeLabel: "kling-1.6",
    minSeconds: 4,
    maxSeconds: 10
  },
  {
    provider: "minimax",
    providerLabel: "MiniMax 海螺",
    modelCode: "minimax-hailuo",
    modelCodeLabel: "minimax-hailuo",
    minSeconds: 4,
    maxSeconds: 10
  },
  {
    provider: "59aiapi",
    providerLabel: "59AIAPI",
    modelCode: "seedance2.0",
    modelCodeLabel: "seedance2.0",
    minSeconds: 4,
    maxSeconds: 15
  },
  {
    provider: "59aiapi",
    providerLabel: "59AIAPI",
    modelCode: "seedance1.5-pro",
    modelCodeLabel: "seedance1.5-pro",
    minSeconds: 4,
    maxSeconds: 15
  },
  {
    provider: "59aiapi",
    providerLabel: "59AIAPI",
    modelCode: "doubao-seedance-1.0-pro",
    modelCodeLabel: "doubao-seedance-1.0-pro",
    minSeconds: 5,
    maxSeconds: 15
  },
  {
    provider: "59aiapi",
    providerLabel: "59AIAPI",
    modelCode: "kling-2.0",
    modelCodeLabel: "kling-2.0",
    minSeconds: 4,
    maxSeconds: 10
  },
  {
    provider: "59aiapi",
    providerLabel: "59AIAPI",
    modelCode: "kling-1.6",
    modelCodeLabel: "kling-1.6",
    minSeconds: 4,
    maxSeconds: 10
  },
  {
    provider: "59aiapi",
    providerLabel: "59AIAPI",
    modelCode: "minimax-hailuo",
    modelCodeLabel: "minimax-hailuo",
    minSeconds: 4,
    maxSeconds: 10
  }
];

/* ------------------------------ 分销商 ------------------------------ */

const distributorSeeds: Array<{
  username: string;
  email: string;
  isActive: boolean;
}> = [
  { username: "fendong01", email: "fendong01@dgg.com", isActive: true },
  { username: "shenzhen-vip", email: "shenzhen@dgg.com", isActive: true },
  { username: "beijing-agent", email: "beijing@dgg.com", isActive: true },
  { username: "hangzhou-hezi", email: "hz@dgg.com", isActive: true },
  { username: "guangzhou-ka", email: "gz@dgg.com", isActive: true },
  { username: "chengdu-keji", email: "cd@dgg.com", isActive: false },
  { username: "shanghai-mcn", email: "sh@dgg.com", isActive: true },
  { username: "wuhan-wulian", email: "wh@dgg.com", isActive: true },
  { username: "suzhou-xinghuo", email: "sz@dgg.com", isActive: true },
  { username: "distributor", email: "distributor@dgg.com", isActive: true }
];

export const distributors: Distributor[] = distributorSeeds.map((d, i) => ({
  id: `dist_${i + 1}`,
  username: d.username,
  email: d.email,
  isActive: d.isActive,
  customerCount: 0,
  imageTaskCount: 0,
  videoTaskCount: 0,
  createdAt: daysAgo(90 - i * 3)
}));

/* ------------------------------ 客户 ------------------------------ */

const customerSeeds: Array<{
  username: string;
  email: string;
  isActive: boolean;
  distributor: number | null;
}> = [
  {
    username: "xiaoming",
    email: "xiaoming@qq.com",
    isActive: true,
    distributor: 1
  },
  {
    username: "alice-wang",
    email: "alice.wang@163.com",
    isActive: true,
    distributor: 1
  },
  {
    username: "chenli",
    email: "chenli@dgg.com",
    isActive: true,
    distributor: 2
  },
  {
    username: "daviddesign",
    email: "daviddesign@gmail.com",
    isActive: true,
    distributor: 2
  },
  {
    username: "ericlau",
    email: "ericlau@foxmail.com",
    isActive: true,
    distributor: 3
  },
  { username: "feiye", email: "feiye@dgg.com", isActive: true, distributor: 3 },
  {
    username: "grace-zhou",
    email: "grace.zhou@qq.com",
    isActive: false,
    distributor: 4
  },
  {
    username: "hanshu",
    email: "hanshu@163.com",
    isActive: true,
    distributor: 4
  },
  {
    username: "iris-lin",
    email: "iris.lin@gmail.com",
    isActive: true,
    distributor: 5
  },
  {
    username: "jacksun",
    email: "jacksun@foxmail.com",
    isActive: true,
    distributor: 5
  },
  {
    username: "kiki-luo",
    email: "kiki.luo@qq.com",
    isActive: true,
    distributor: 6
  },
  { username: "liwei", email: "liwei@dgg.com", isActive: true, distributor: 7 },
  { username: "momo", email: "momo@163.com", isActive: true, distributor: 7 },
  {
    username: "nicole",
    email: "nicole@dgg.com",
    isActive: false,
    distributor: 8
  },
  {
    username: "ocean-yu",
    email: "ocean.yu@gmail.com",
    isActive: true,
    distributor: 8
  },
  {
    username: "peter-pan",
    email: "peter.pan@qq.com",
    isActive: true,
    distributor: 9
  },
  {
    username: "qiqi",
    email: "qiqi@foxmail.com",
    isActive: true,
    distributor: 10
  },
  {
    username: "rui-ke",
    email: "rui.ke@163.com",
    isActive: true,
    distributor: 10
  },
  {
    username: "sunny-gao",
    email: "sunny.gao@gmail.com",
    isActive: true,
    distributor: null
  },
  {
    username: "tony-xu",
    email: "tony.xu@qq.com",
    isActive: true,
    distributor: null
  },
  {
    username: "vivi-chen",
    email: "vivi.chen@qq.com",
    isActive: true,
    distributor: 1
  },
  {
    username: "wesley-zhou",
    email: "wesley.zhou@163.com",
    isActive: true,
    distributor: 2
  },
  {
    username: "xin-he",
    email: "xin.he@gmail.com",
    isActive: true,
    distributor: 3
  },
  {
    username: "yoyo-wang",
    email: "yoyo.wang@qq.com",
    isActive: true,
    distributor: 4
  },
  {
    username: "zack-ma",
    email: "zack.ma@foxmail.com",
    isActive: true,
    distributor: 5
  },
  {
    username: "amy-liu",
    email: "amy.liu@qq.com",
    isActive: true,
    distributor: 6
  },
  {
    username: "bob-wu",
    email: "bob.wu@163.com",
    isActive: true,
    distributor: 7
  },
  {
    username: "cindy-zhang",
    email: "cindy.zhang@gmail.com",
    isActive: true,
    distributor: 8
  },
  {
    username: "daniel-li",
    email: "daniel.li@qq.com",
    isActive: true,
    distributor: 9
  },
  {
    username: "emma-sun",
    email: "emma.sun@foxmail.com",
    isActive: true,
    distributor: 10
  }
];

export const customers: Customer[] = customerSeeds.map((c, i) => {
  const dist = c.distributor ? distributors[c.distributor - 1] : null;
  return {
    id: `cust_${i + 1}`,
    username: c.username,
    email: c.email,
    role: "CUSTOMER",
    availablePoints: randomInt(1000, 50000),
    frozenPoints: randomInt(0, 3000),
    distributorId: dist?.id ?? null,
    distributorName: dist?.username ?? null,
    isActive: c.isActive,
    createdAt: daysAgo(120 - i * 4)
  };
});

/* ------------------------------ 积分流水 ------------------------------ */

export const pointLedgers: CustomerPointRecord[] = [];
customers.forEach(cust => {
  pointLedgers.push({
    id: `ledger_${cust.id}_1`,
    customerId: cust.id,
    type: "RECHARGE",
    amountPoints: 5000,
    balanceAfterPoints: 5000,
    reason: "后台充值(测试数据)",
    createdAt: daysAgo(30)
  });
  pointLedgers.push({
    id: `ledger_${cust.id}_2`,
    customerId: cust.id,
    type: "CONSUME",
    amountPoints: -randomInt(200, 800),
    balanceAfterPoints: Math.max(0, cust.availablePoints),
    reason: "视频任务消费",
    createdAt: daysAgo(15)
  });
  pointLedgers.push({
    id: `ledger_${cust.id}_3`,
    customerId: cust.id,
    type: "MANUAL_ADJUSTMENT",
    amountPoints: randomInt(-500, 1000),
    balanceAfterPoints: cust.availablePoints,
    reason: "运营活动调整",
    createdAt: daysAgo(3)
  });
});

/* ------------------------------ 客户默认价格(透视) & 专属覆盖价 ------------------------------ */

export const defaultPrices: CustomerDefaultPrice[] = [
  {
    modelId: "model_1",
    modelDisplayName: "Seedance 2.0",
    shortPrice: 20,
    longPrice: 50,
    effectiveAt: daysAgo(30)
  },
  {
    modelId: "model_2",
    modelDisplayName: "豆包·Seedance 1.0 Pro",
    shortPrice: 30,
    longPrice: 80,
    effectiveAt: daysAgo(30)
  },
  {
    modelId: "model_3",
    modelDisplayName: "可灵 2.0",
    shortPrice: 25,
    longPrice: 60,
    effectiveAt: daysAgo(30)
  },
  {
    modelId: "model_4",
    modelDisplayName: "海螺 AI",
    shortPrice: 15,
    longPrice: 40,
    effectiveAt: daysAgo(30)
  }
];

export const customerOverrides: CustomerPriceOverride[] = [
  {
    id: "co_1",
    customerId: "cust_1",
    customerName: "xiaoming",
    modelId: "model_1",
    modelDisplayName: "Seedance 2.0",
    durationBucket: "SHORT",
    points: 18,
    effectiveAt: daysAgo(10)
  },
  {
    id: "co_2",
    customerId: "cust_1",
    customerName: "xiaoming",
    modelId: "model_1",
    modelDisplayName: "Seedance 2.0",
    durationBucket: "LONG",
    points: 45,
    effectiveAt: daysAgo(10)
  },
  {
    id: "co_3",
    customerId: "cust_3",
    customerName: "chenli",
    modelId: "model_2",
    modelDisplayName: "豆包·Seedance 1.0 Pro",
    durationBucket: "SHORT",
    points: 28,
    effectiveAt: daysAgo(8)
  },
  {
    id: "co_4",
    customerId: "cust_5",
    customerName: "ericlau",
    modelId: "model_3",
    modelDisplayName: "可灵 2.0",
    durationBucket: "LONG",
    points: 55,
    effectiveAt: daysAgo(7)
  },
  {
    id: "co_5",
    customerId: "cust_11",
    customerName: "kiki-luo",
    modelId: "model_1",
    modelDisplayName: "Seedance 2.0",
    durationBucket: "SHORT",
    points: 16,
    effectiveAt: daysAgo(5)
  },
  {
    id: "co_6",
    customerId: "cust_17",
    customerName: "qiqi",
    modelId: "model_1",
    modelDisplayName: "Seedance 2.0",
    durationBucket: "LONG",
    points: 48,
    effectiveAt: daysAgo(4)
  }
];

/* ------------------------------ 佣金规则(公开) ------------------------------ */

export const commissionRules: CommissionRule[] = [
  {
    id: "cr_1",
    distributorId: "dist_1",
    distributorName: "fendong01",
    modelId: "model_1",
    modelDisplayName: "Seedance 2.0",
    longCommissionFen: 100,
    shortDiscountBps: 2000,
    effectiveAt: daysAgo(20)
  },
  {
    id: "cr_2",
    distributorId: "dist_1",
    distributorName: "fendong01",
    modelId: "model_3",
    modelDisplayName: "可灵 2.0",
    longCommissionFen: 80,
    shortDiscountBps: 1000,
    effectiveAt: daysAgo(20)
  },
  {
    id: "cr_3",
    distributorId: "dist_2",
    distributorName: "shenzhen-vip",
    modelId: "model_1",
    modelDisplayName: "Seedance 2.0",
    longCommissionFen: 90,
    shortDiscountBps: 2500,
    effectiveAt: daysAgo(18)
  },
  {
    id: "cr_4",
    distributorId: "dist_3",
    distributorName: "beijing-agent",
    modelId: "model_2",
    modelDisplayName: "豆包·Seedance 1.0 Pro",
    longCommissionFen: 120,
    shortDiscountBps: 1500,
    effectiveAt: daysAgo(15)
  },
  {
    id: "cr_5",
    distributorId: "dist_5",
    distributorName: "guangzhou-ka",
    modelId: "model_1",
    modelDisplayName: "Seedance 2.0",
    longCommissionFen: 110,
    shortDiscountBps: 2000,
    effectiveAt: daysAgo(12)
  },
  {
    id: "cr_6",
    distributorId: "dist_7",
    distributorName: "shanghai-mcn",
    modelId: "model_4",
    modelDisplayName: "海螺 AI",
    longCommissionFen: 60,
    shortDiscountBps: 1000,
    effectiveAt: daysAgo(9)
  },
  {
    id: "cr_7",
    distributorId: "dist_10",
    distributorName: "distributor",
    modelId: "model_1",
    modelDisplayName: "Seedance 2.0",
    longCommissionFen: 95,
    shortDiscountBps: 2000,
    effectiveAt: daysAgo(11)
  },
  {
    id: "cr_8",
    distributorId: "dist_10",
    distributorName: "distributor",
    modelId: "model_2",
    modelDisplayName: "豆包·Seedance 1.0 Pro",
    longCommissionFen: 130,
    shortDiscountBps: 1500,
    effectiveAt: daysAgo(11)
  }
];

/* ------------------------------ 私有结算比例 ------------------------------ */

export const privateRates: PrivateRate[] = [
  {
    id: "pr_1",
    distributorId: "dist_1",
    distributorName: "fendong01",
    modelId: "model_1",
    modelDisplayName: "Seedance 2.0",
    privateRatePercent: 80,
    effectiveAt: daysAgo(6)
  },
  {
    id: "pr_2",
    distributorId: "dist_1",
    distributorName: "fendong01",
    modelId: "model_3",
    modelDisplayName: "可灵 2.0",
    privateRatePercent: 85,
    effectiveAt: daysAgo(6)
  },
  {
    id: "pr_3",
    distributorId: "dist_2",
    distributorName: "shenzhen-vip",
    modelId: "model_1",
    modelDisplayName: "Seedance 2.0",
    privateRatePercent: 75,
    effectiveAt: daysAgo(5)
  },
  {
    id: "pr_4",
    distributorId: "dist_3",
    distributorName: "beijing-agent",
    modelId: "model_2",
    modelDisplayName: "豆包·Seedance 1.0 Pro",
    privateRatePercent: 70,
    effectiveAt: daysAgo(4)
  },
  {
    id: "pr_5",
    distributorId: "dist_4",
    distributorName: "hangzhou-hezi",
    modelId: "model_1",
    modelDisplayName: "Seedance 2.0",
    privateRatePercent: 90,
    effectiveAt: daysAgo(3)
  },
  {
    id: "pr_6",
    distributorId: "dist_5",
    distributorName: "guangzhou-ka",
    modelId: "model_1",
    modelDisplayName: "Seedance 2.0",
    privateRatePercent: 65,
    effectiveAt: daysAgo(3)
  },
  {
    id: "pr_7",
    distributorId: "dist_5",
    distributorName: "guangzhou-ka",
    modelId: "model_2",
    modelDisplayName: "豆包·Seedance 1.0 Pro",
    privateRatePercent: 70,
    effectiveAt: daysAgo(3)
  },
  {
    id: "pr_8",
    distributorId: "dist_7",
    distributorName: "shanghai-mcn",
    modelId: "model_4",
    modelDisplayName: "海螺 AI",
    privateRatePercent: 88,
    effectiveAt: daysAgo(2)
  },
  {
    id: "pr_9",
    distributorId: "dist_8",
    distributorName: "wuhan-wulian",
    modelId: "model_1",
    modelDisplayName: "Seedance 2.0",
    privateRatePercent: 78,
    effectiveAt: daysAgo(2)
  },
  {
    id: "pr_10",
    distributorId: "dist_9",
    distributorName: "suzhou-xinghuo",
    modelId: "model_3",
    modelDisplayName: "可灵 2.0",
    privateRatePercent: 82,
    effectiveAt: daysAgo(1)
  },
  {
    id: "pr_11",
    distributorId: "dist_10",
    distributorName: "distributor",
    modelId: "model_1",
    modelDisplayName: "Seedance 2.0",
    privateRatePercent: 80,
    effectiveAt: daysAgo(1)
  },
  {
    id: "pr_12",
    distributorId: "dist_10",
    distributorName: "distributor",
    modelId: "model_2",
    modelDisplayName: "豆包·Seedance 1.0 Pro",
    privateRatePercent: 75,
    effectiveAt: daysAgo(1)
  }
];

/* ------------------------------ 视频任务(50 条,按规格分布) ------------------------------ */

const aspectRatios = ["16:9", "9:16", "1:1"];
const shortSeconds = [5, 8, 10];
const longSeconds = [12, 15];

interface TaskSeed {
  customerIdx: number;
  modelIdx: number;
  bucket: DurationBucket;
  status: GenerationStatus;
  submission: SubmissionStatus;
  asset: AssetStatus;
  days: number;
  failed?: boolean;
}

const taskSeeds: TaskSeed[] = [];

// PENDING 20%(10)
for (let i = 0; i < 10; i++) {
  taskSeeds.push({
    customerIdx: i % customers.length,
    modelIdx: i % models.length,
    bucket: i % 2 === 0 ? "SHORT" : "LONG",
    status: "PENDING",
    submission: "NOT_SUBMITTED",
    asset: "DOWNLOAD_PENDING",
    days: i % 2
  });
}

// QUEUED 10%(5)
for (let i = 0; i < 5; i++) {
  taskSeeds.push({
    customerIdx: (i + 3) % customers.length,
    modelIdx: (i + 1) % models.length,
    bucket: i % 2 === 0 ? "SHORT" : "LONG",
    status: "QUEUED",
    submission: "NOT_SUBMITTED",
    asset: "DOWNLOAD_PENDING",
    days: 0
  });
}

// RUNNING 10%(5)
for (let i = 0; i < 5; i++) {
  const unknown = i === 0;
  taskSeeds.push({
    customerIdx: (i + 6) % customers.length,
    modelIdx: (i + 2) % models.length,
    bucket: i % 2 === 0 ? "SHORT" : "LONG",
    status: "RUNNING",
    submission: unknown
      ? "SUBMISSION_UNKNOWN"
      : i % 2 === 0
        ? "SUBMITTING"
        : "SUBMITTED",
    asset: i % 2 === 0 ? "DOWNLOADING" : "DOWNLOAD_PENDING",
    days: 0
  });
}

// SUCCEEDED 50%(25),其中约 1/7 为下载失败(异常)
for (let i = 0; i < 25; i++) {
  const downloadFailed = i % 7 === 0;
  taskSeeds.push({
    customerIdx: (i + 1) % customers.length,
    modelIdx: (i + 1) % models.length,
    bucket: i % 2 === 0 ? "SHORT" : "LONG",
    status: "SUCCEEDED",
    submission: "SUBMITTED",
    asset: downloadFailed ? "DOWNLOAD_FAILED" : "READY",
    days: i % 9
  });
}

// FAILED 10%(5)
for (let i = 0; i < 5; i++) {
  taskSeeds.push({
    customerIdx: (i + 2) % customers.length,
    modelIdx: (i + 3) % models.length,
    bucket: i % 2 === 0 ? "SHORT" : "LONG",
    status: "FAILED",
    submission: i % 2 === 0 ? "SUBMISSION_FAILED" : "SUBMITTED",
    asset: i % 2 === 0 ? "DOWNLOAD_PENDING" : "DOWNLOAD_FAILED",
    days: 1 + (i % 4),
    failed: true
  });
}

export const tasks: VideoTaskDetail[] = taskSeeds.map((s, i) => {
  const cust = customers[s.customerIdx];
  const model = models[s.modelIdx];
  const seconds =
    s.bucket === "SHORT"
      ? shortSeconds[randomInt(0, shortSeconds.length - 1)]
      : longSeconds[randomInt(0, longSeconds.length - 1)];
  const createdAt = daysAgo(s.days);
  const hasProviderTaskId =
    s.submission === "SUBMITTING" ||
    s.submission === "SUBMITTED" ||
    s.submission === "SUBMISSION_UNKNOWN";
  return {
    id: `task_${i + 1}`,
    customerId: cust.id,
    customerName: cust.username,
    modelId: model.id,
    modelDisplayNameSnapshot: model.displayName,
    seconds,
    aspectRatio: aspectRatios[randomInt(0, aspectRatios.length - 1)],
    generationStatus: s.status,
    submissionStatus: s.submission,
    assetStatus: s.asset,
    durationBucket: s.bucket,
    progress:
      s.status === "SUCCEEDED"
        ? 100
        : s.status === "RUNNING"
          ? randomInt(20, 80)
          : s.status === "FAILED"
            ? randomInt(10, 50)
            : 0,
    providerTaskId: hasProviderTaskId
      ? `pt_${i + 1}_${randomInt(10000, 99999)}`
      : null,
    errorMessage: s.failed ? "模型生成超时,请重试或联系平台" : null,
    createdAt,
    prompt: `一段关于${cust.username}品牌形象的宣传短片,氛围感十足`,
    providerError:
      s.status === "FAILED" ? "upstream: provider returned HTTP 504" : null,
    downloadError:
      s.asset === "DOWNLOAD_FAILED"
        ? "download: network timeout after 3 retries"
        : null,
    queueDeliveryStatus: "RECEIVED",
    downloadAttempts:
      s.asset === "DOWNLOAD_FAILED"
        ? 3
        : s.asset === "READY" || s.asset === "DOWNLOADING"
          ? 1
          : 0,
    providerSubmittedAt: hasProviderTaskId ? createdAt : null,
    customerPointsSnapshot: s.bucket === "SHORT" ? 20 : 50,
    commissionBaseFenSnapshot: 100,
    shortDiscountBpsSnapshot: 2000,
    privateSettlementRateBpsSnapshot: 8000,
    traceId: `trace_${i + 1}_${randomInt(100000, 999999)}`,
    settledAt: null
  };
});

/* ------------------------------ 结算记录(每分销商 ≥3 条) ------------------------------ */

const settlementModelPool = [
  { modelId: "model_1", display: "Seedance 2.0" },
  { modelId: "model_2", display: "豆包·Seedance 1.0 Pro" },
  { modelId: "model_3", display: "可灵 2.0" },
  { modelId: "model_4", display: "海螺 AI" }
];

export const settlements: Settlement[] = [];
{
  let stIdx = 1;
  let stiIdx = 1;
  distributors.forEach((dist, di) => {
    const confirmTimes = [
      daysAgo(40 - di * 3),
      daysAgo(25 - di * 2),
      daysAgo(10 - di)
    ];
    confirmTimes.forEach((confirmedAt, k) => {
      const itemCount = 2 + ((di + k) % 2);
      const items: SettlementItem[] = [];
      let totalCount = 0;
      let totalFen = 0;
      for (let m = 0; m < itemCount; m++) {
        const pool = settlementModelPool[(di + m) % settlementModelPool.length];
        const bucket: DurationBucket = m % 2 === 0 ? "SHORT" : "LONG";
        const count = 40 + ((di * 7 + m * 13 + k * 5) % 160);
        const unitFen = bucket === "SHORT" ? 80 : 100;
        const subtotalFen = count * unitFen;
        items.push({
          id: `sti_${stiIdx++}`,
          modelDisplayName: pool.display,
          durationBucket: bucket,
          count,
          subtotalFen
        });
        totalCount += count;
        totalFen += subtotalFen;
      }
      settlements.push({
        id: `st_${stIdx++}`,
        distributorId: dist.id,
        distributorName: dist.username,
        confirmedAt,
        adjustedVideoCount: totalCount,
        settlementAmountFen: totalFen,
        status: "CONFIRMED",
        items
      });
    });
  });
}

/* ------------------------------ 审计日志 ------------------------------ */

const auditActions = [
  {
    operationType: "创建客户账号",
    targetType: "Customer",
    detail: "新增客户,初始积分 0"
  },
  {
    operationType: "调整客户积分",
    targetType: "Customer",
    detail: "人工调整积分 +200,备注:运营活动"
  },
  {
    operationType: "修改客户价格",
    targetType: "CustomerPriceOverride",
    detail: "设置专属价格 Seedance2.0/短视频 18 积分"
  },
  {
    operationType: "修改佣金规则",
    targetType: "CommissionRule",
    detail: "长视频佣金 100→110 分"
  },
  {
    operationType: "修改私有比例",
    targetType: "PrivateRate",
    detail: "私有结算比例 80%→75%"
  },
  {
    operationType: "确认结算",
    targetType: "Settlement",
    detail: "确认结算 245 条视频,金额 212.50 元"
  },
  {
    operationType: "启用客户",
    targetType: "Customer",
    detail: "客户状态 禁用→启用"
  },
  {
    operationType: "禁用客户",
    targetType: "Customer",
    detail: "客户状态 启用→禁用"
  },
  {
    operationType: "删除分销商",
    targetType: "Distributor",
    detail: "删除分销商 chengdu-keji"
  },
  {
    operationType: "设置默认模型",
    targetType: "VideoModel",
    detail: "默认模型设为 Seedance 2.0"
  },
  {
    operationType: "一键统一客户价格",
    targetType: "BatchPrice",
    detail: "批量设置 Seedance2.0 SHORT=20/LONG=50"
  },
  {
    operationType: "一键统一佣金价格",
    targetType: "BatchCommission",
    detail: "批量设置可灵2.0 长佣金=90 分"
  },
  {
    operationType: "人工标记任务",
    targetType: "VideoTask",
    detail: "人工标记任务为失败,备注:内容违规"
  }
];

export const auditLogs: AuditLog[] = Array.from({ length: 60 }, (_, i) => {
  const isSuper = i % 3 !== 0;
  const a = auditActions[randomInt(0, auditActions.length - 1)];
  return {
    id: `audit_${i + 1}`,
    operatorName: isSuper ? "admin" : "staff01",
    role: isSuper ? "SUPER_ADMIN" : "STAFF_ADMIN",
    operationType: a.operationType,
    targetType: a.targetType,
    targetId: `${a.targetType.toLowerCase()}_${randomInt(1, 20)}`,
    detail: a.detail,
    ipAddress: `192.168.${randomInt(1, 10)}.${randomInt(2, 254)}`,
    createdAt: minutesAgo(randomInt(30, 43200))
  };
});

/** 当前分销商工作台对应的分销商(登录账号 distributor 对应 dist_10) */
export const currentDistributorId = "dist_10";
