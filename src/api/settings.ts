/**
 * 后台设置 API(Http)：全局默认价格（模型创建预填用）
 * 值域为积分（后端存储），前端换算为元展示后再写回
 */
import { http } from "@/utils/http";
import type { ModelDefaultPrices } from "@/types/admin";
import type { ApiResponse } from "@/types/business";

/** 读取全局默认价格（登录即可读；无记录时返回后端默认值） */
export function getModelDefaultPrices(): Promise<
  ApiResponse<ModelDefaultPrices>
> {
  return http.request<ApiResponse<ModelDefaultPrices>>(
    "get",
    "/admin/settings/model-defaults"
  );
}

/** 保存全局默认价格（@SuperAdminOnly，前端按超管门控） */
export function updateModelDefaultPrices(
  data: ModelDefaultPrices
): Promise<ApiResponse<ModelDefaultPrices>> {
  return http.request<ApiResponse<ModelDefaultPrices>>(
    "put",
    "/admin/settings/model-defaults",
    { data }
  );
}
