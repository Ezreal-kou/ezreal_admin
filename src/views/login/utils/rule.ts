import { reactive } from "vue";
import type { FormRules } from "element-plus";

/**
 * 登录校验：与「新增分销商/客户」的密码策略统一（至少 6 位，不强制复杂度）。
 * 注册端允许的密码（如 123456）在登录端必须也能通过，否则注册了却登不进来。
 */
const loginRules = reactive<FormRules>({
  password: [
    {
      validator: (rule, value, callback) => {
        if (value === "") {
          callback(new Error("请输入密码"));
        } else if (value.length < 6) {
          callback(new Error("密码至少 6 位"));
        } else {
          callback();
        }
      },
      trigger: "blur"
    }
  ]
});

export { loginRules };
