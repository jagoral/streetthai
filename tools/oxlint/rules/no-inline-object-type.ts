import type { RuleTester } from "oxlint/plugins-dev";

type OxlintRule = Parameters<RuleTester["run"]>[1];
type Visitor = ReturnType<NonNullable<OxlintRule["create"]>>;
type TypeLiteral = Parameters<NonNullable<Visitor["TSTypeLiteral"]>>[0];
type AstNode = TypeLiteral["parent"];

export const noInlineObjectTypeRule: OxlintRule = {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Require object shapes used inside a function to be declared as a named interface.",
    },
    messages: {
      noInlineObjectType:
        "Declare this object shape as a named interface outside the function and reference it by name.",
    },
  },
  create(context) {
    return {
      TSTypeLiteral(node) {
        if (!isInlineInFunction(node)) return;
        context.report({ node, messageId: "noInlineObjectType" });
      },
    };
  },
};

const FUNCTION_TYPES: ReadonlySet<string> = new Set([
  "FunctionDeclaration",
  "FunctionExpression",
  "ArrowFunctionExpression",
  "TSDeclareFunction",
]);

const NAMED_DECLARATION_TYPES: ReadonlySet<string> = new Set([
  "TSInterfaceDeclaration",
  "TSTypeAliasDeclaration",
  "TSTypeLiteral",
]);

function isInlineInFunction(node: TypeLiteral): boolean {
  let ancestor: AstNode | null = node.parent;
  for (; ancestor; ancestor = ancestor.parent) {
    if (NAMED_DECLARATION_TYPES.has(ancestor.type)) return false;
    if (FUNCTION_TYPES.has(ancestor.type)) return true;
  }
  return false;
}
