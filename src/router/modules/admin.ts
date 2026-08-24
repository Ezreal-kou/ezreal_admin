/**
 * 管理后台路由(一级菜单)
 * 每个业务页为一条扁平顶级路由(component 直接挂载页面组件),由根路由 "/" 的 Layout 渲染
 * 菜单展示:SidebarItem 对无子级的叶子路由渲染为单个一级菜单项
 * 页面可见性:SUPER_ADMIN / STAFF_ADMIN
 * 分销佣金价格仅 STAFF_ADMIN(SUPER_ADMIN 隐藏);私有结算折算页已整体隐藏(roles 为空,菜单与路由均不可见)
 */
const Layout = () => import("@/layout/index.vue");

export default [
  /** 根路由:承载布局容器,默认跳转管理首页(rank:0 保证永远排在第一位,showLink:false 不参与菜单) */
  {
    path: "/",
    name: "Home",
    component: Layout,
    redirect: "/dashboard",
    meta: {
      title: "",
      showLink: false,
      rank: 0
    }
  },
  {
    path: "/dashboard",
    name: "AdminDashboard",
    component: () => import("@/views/admin/dashboard/index.vue"),
    meta: {
      title: "管理首页",
      icon: "ep:odometer",
      rank: 1,
      roles: ["SUPER_ADMIN", "STAFF_ADMIN"]
    }
  },
  {
    path: "/customers",
    name: "AdminCustomers",
    component: () => import("@/views/admin/customers/index.vue"),
    meta: {
      title: "客户管理",
      icon: "ep:user",
      rank: 2,
      roles: ["SUPER_ADMIN", "STAFF_ADMIN"]
    }
  },
  {
    path: "/distributors",
    name: "AdminDistributors",
    component: () => import("@/views/admin/distributors/index.vue"),
    meta: {
      title: "分销商管理",
      icon: "ep:shop",
      rank: 3,
      roles: ["SUPER_ADMIN", "STAFF_ADMIN"]
    }
  },
  {
    path: "/models",
    name: "AdminModels",
    component: () => import("@/views/admin/models/index.vue"),
    meta: {
      title: "模型管理",
      icon: "ep:video-camera",
      rank: 4,
      roles: ["SUPER_ADMIN", "STAFF_ADMIN"]
    }
  },
  {
    path: "/pricing/customer",
    name: "AdminPricingCustomer",
    component: () => import("@/views/admin/pricing/customer.vue"),
    meta: {
      title: "客户积分价格",
      icon: "ep:coins",
      rank: 5,
      roles: ["SUPER_ADMIN", "STAFF_ADMIN"]
    }
  },
  {
    path: "/pricing/commission",
    name: "AdminPricingCommission",
    component: () => import("@/views/admin/pricing/commission.vue"),
    meta: {
      title: "分销佣金价格",
      icon: "ep:wallet",
      rank: 6,
      // 仅 STAFF_ADMIN 可见(SUPER_ADMIN 隐藏)
      roles: ["STAFF_ADMIN"]
    }
  },
  {
    path: "/private-rate",
    name: "AdminPrivateRate",
    component: () => import("@/views/admin/private-rate/index.vue"),
    meta: {
      title: "私有结算折算",
      icon: "ep:lock",
      rank: 7,
      // 整体隐藏:roles 为空对任何角色菜单/路由均不可见
      roles: []
    }
  },
  {
    path: "/tasks",
    name: "AdminTasks",
    redirect: "/tasks/video",
    meta: {
      title: "任务运维",
      icon: "ep:data-analysis",
      rank: 8,
      roles: ["SUPER_ADMIN", "STAFF_ADMIN"]
    },
    // 子路由必须用绝对路径(/tasks/xxx)而非相对(video):
    // formatFlatteningRoutes 会把子路由拍平成独立的根级记录,与嵌套在父级下的同名子路由
    // 按 name 互相顶替;若用相对路径,拍平副本变成根级 /video、/image 导致 /tasks/video 失配
    children: [
      {
        path: "/tasks/video",
        name: "AdminVideoTasks",
        component: () => import("@/views/admin/tasks/video/index.vue"),
        meta: {
          title: "视频任务运维",
          roles: ["SUPER_ADMIN", "STAFF_ADMIN"]
        }
      },
      {
        path: "/tasks/image",
        name: "AdminImageTasks",
        component: () => import("@/views/admin/tasks/image/index.vue"),
        meta: {
          title: "图片任务运维",
          roles: ["SUPER_ADMIN", "STAFF_ADMIN"]
        }
      }
    ]
  },
  {
    path: "/audit",
    name: "AdminAudit",
    component: () => import("@/views/admin/audit/index.vue"),
    meta: {
      title: "审计日志",
      icon: "ep:document-copy",
      rank: 9,
      roles: ["SUPER_ADMIN", "STAFF_ADMIN"]
    }
  },
  {
    path: "/inspiration",
    name: "AdminInspiration",
    component: () => import("@/views/admin/inspiration/index.vue"),
    meta: {
      title: "灵感社区管理",
      icon: "ep:star",
      rank: 10,
      roles: ["SUPER_ADMIN", "STAFF_ADMIN"]
    }
  }
] satisfies RouteConfigsTable[];
