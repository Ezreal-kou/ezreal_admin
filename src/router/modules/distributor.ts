/**
 * 分销商工作台路由(一级菜单,扁平顶级路由,由根 Layout 渲染)
 * 页面可见性:仅 DISTRIBUTOR
 * 「工作台概览」「我的客户」为两个独立一级菜单;佣金页(showLink:false)保留路由但菜单隐藏
 */
export default [
  {
    path: "/distributor/dashboard",
    name: "DistributorDashboard",
    component: () => import("@/views/distributor/dashboard/index.vue"),
    meta: {
      title: "工作台概览",
      icon: "ep:home-filled",
      rank: 10,
      roles: ["DISTRIBUTOR"]
    }
  },
  {
    path: "/distributor/customers",
    name: "DistributorCustomers",
    component: () => import("@/views/distributor/customers/index.vue"),
    meta: {
      title: "我的客户",
      icon: "ep:user",
      rank: 11,
      roles: ["DISTRIBUTOR"]
    }
  },
  {
    path: "/distributor/commission",
    name: "DistributorCommission",
    component: () => import("@/views/distributor/commission/index.vue"),
    meta: {
      title: "佣金",
      icon: "ep:tickets",
      rank: 12,
      roles: ["DISTRIBUTOR"],
      // 菜单隐藏、路由保留(直链可达,页面为占位文案)
      showLink: false
    }
  }
] satisfies RouteConfigsTable[];
