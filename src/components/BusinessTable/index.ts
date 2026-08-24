import businessTable from "./index.vue";
import { withInstall } from "@pureadmin/utils";

/** 业务表格:基于 `@pureadmin/table` 封装,内置分页状态与 PureTableBar 工具栏 */
export const BusinessTable = withInstall(businessTable);
