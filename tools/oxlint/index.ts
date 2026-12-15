import { noBareErrorRule } from "./rules/no-bare-error.ts";
import { noInlineObjectTypeRule } from "./rules/no-inline-object-type.ts";

export default {
  meta: {
    name: "streetthai",
  },
  rules: {
    "no-bare-error": noBareErrorRule,
    "no-inline-object-type": noInlineObjectTypeRule,
  },
};
