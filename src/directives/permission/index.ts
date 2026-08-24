import type { Directive, DirectiveBinding } from "vue";
import { hasPerms } from "@/utils/auth";

/**
 * 按钮级别权限指令 v-permission
 * 根据登录接口返回的 permissions 字段判断(SUPER_ADMIN 为 `*:*:*` 全部放行)
 * 用法: v-permission="'admin:customer:edit'"  或  v-permission="['admin:a','admin:b']"(全部命中才显示)
 * 注意:STAFF_ADMIN 对敏感操作应“禁用而非隐藏”,请在页面对敏感按钮使用 :disabled="!isSuperAdmin"
 */
export const permission: Directive = {
  mounted(el: HTMLElement, binding: DirectiveBinding<string | Array<string>>) {
    const { value } = binding;
    if (value) {
      if (!hasPerms(value)) {
        el.parentNode?.removeChild(el);
      }
    } else {
      throw new Error(
        `[Directive: permission]: need a permission code! Like v-permission="'admin:customer:edit'"`
      );
    }
  }
};
