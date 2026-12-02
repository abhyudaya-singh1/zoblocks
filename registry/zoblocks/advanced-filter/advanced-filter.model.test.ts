import { describe, expect, it } from "vitest";
import {
  canApply,
  countRules,
  emptyTree,
  firstBlockingRule,
  isRuleComplete,
  validateRule,
  type FilterField,
  type FilterTree,
  type Operator,
  type Rule,
} from "./advanced-filter.model";

const fields: FilterField[] = [
  { id: "status", label: "Status", kind: "text" },
  { id: "phq9", label: "PHQ-9", kind: "measure", range: { min: 0, max: 27 } },
  { id: "next", label: "Next contact", kind: "date" },
];

const one = (field: string, operator: Operator, values: string[]): FilterTree => ({
  connector: "and",
  groups: [{ id: "g", connector: "and", rules: [{ id: "r", field, operator, values }] }],
});

function firstRule(tree: FilterTree): Rule {
  const rule = tree.groups[0]?.rules[0];
  if (!rule) throw new Error("tree has no rule");
  return rule;
}

describe("advanced filter model", () => {
  it("starts as one empty, incomplete starter row", () => {
    const t = emptyTree();
    expect(countRules(t)).toBe(1);
    expect(isRuleComplete(firstRule(t))).toBe(false);
    expect(canApply(t, null, fields)).toBe(false);
  });

  it("rejects a PHQ-9 score above 27 and a range in the wrong order", () => {
    const high = firstRule(one("phq9", "at-least", ["28"]));
    expect(validateRule(high, fields[1])).toBe("out-of-range");
    const wrongOrder = firstRule(one("phq9", "between", ["12", "5"]));
    expect(validateRule(wrongOrder, fields[1])).toBe("range-order");
  });

  it("allows a date range that ends on its start date, rejects one that ends before", () => {
    const same = firstRule(one("next", "between", ["2026-10-01", "2026-10-01"]));
    const before = firstRule(one("next", "between", ["2026-10-02", "2026-10-01"]));
    expect(validateRule(same, fields[2])).toBeNull();
    expect(validateRule(before, fields[2])).toBe("range-order");
  });

  it("names the rule that blocks Apply", () => {
    const t = one("status", "is", []);
    expect(firstBlockingRule(t, fields)?.field).toBe("status");
  });

  it("enables Apply only when the draft differs from the applied tree", () => {
    const t = one("status", "is", ["Active"]);
    expect(canApply(t, null, fields)).toBe(true);
    expect(canApply(t, one("status", "is", ["Active"]), fields)).toBe(false);
    expect(canApply(t, one("status", "is", ["Pending"]), fields)).toBe(true);
  });
});
