import * as React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, vi } from "vitest";
import {
  expectInteractivesAreNamed,
  expectNoLeakedValues,
  itMeetsTheContract,
} from "../../../test/contract";
import {
  AdvancedFilter,
  addGroup,
  addRule,
  canApply,
  changeField,
  changeOperator,
  countRules,
  emptyTree,
  firstBlockingRule,
  isRuleComplete,
  removeRule,
  setConnector,
  setGroupConnector,
  validateRule,
  type FilterField,
  type FilterTree,
  type Operator,
  type Rule,
} from "./advanced-filter";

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
function field(id: string): FilterField {
  const f = fields.find((x) => x.id === id);
  if (!f) throw new Error(`no field ${id}`);
  return f;
}

const ruleIds = (t: FilterTree) => t.groups.flatMap((g) => g.rules.map((r) => r.id));

describe("advanced filter tree editing", () => {
  it("picking a field sets its first operator and clears the values", () => {
    const t = emptyTree();
    const next = changeField(t, firstRule(t).id, field("phq9"));
    expect(firstRule(next)).toMatchObject({ field: "phq9", operator: "at-least", values: [] });
  });

  it("changing the operator clears the values", () => {
    const t = one("phq9", "at-least", ["12"]);
    const next = changeOperator(t, firstRule(t).id, "between");
    expect(firstRule(next)).toMatchObject({ operator: "between", values: [] });
  });

  it("adds a nested rule to a group and a new group at the top level", () => {
    let t = emptyTree();
    t = addRule(t, t.groups[0]?.id ?? "");
    expect(t.groups[0]?.rules).toHaveLength(2);
    t = addGroup(t);
    expect(t.groups).toHaveLength(2);
    expect(countRules(t)).toBe(3);
  });

  it("drops an emptied group, and the last rule left becomes the starter row", () => {
    let t = addGroup(emptyTree());
    const [first, second] = ruleIds(t);
    t = removeRule(t, first ?? "");
    expect(t.groups).toHaveLength(1);
    expect(ruleIds(t)).toEqual([second]);
    const cleared = removeRule(t, second ?? "");
    expect(countRules(cleared)).toBe(1);
    expect(firstRule(cleared).field).toBeNull();
  });

  it("sets the outer and the group connector independently", () => {
    let t = addGroup(emptyTree());
    t = setGroupConnector(t, t.groups[0]?.id ?? "", "or");
    t = setConnector(t, "or");
    expect(t.connector).toBe("or");
    expect(t.groups[0]?.connector).toBe("or");
    expect(t.groups[1]?.connector).toBe("and");
  });
});

afterEach(cleanup);

type User = ReturnType<typeof userEvent.setup>;

const nth = (els: HTMLElement[], index: number): HTMLElement => {
  const el = els[index];
  if (!el) throw new Error(`no element at ${index}`);
  return el;
};

const isUnavailable = (el: HTMLElement) => el.getAttribute("aria-disabled") === "true";
const apply = () => screen.getByRole("button", { name: "Apply" });

function setup(props: Partial<React.ComponentProps<typeof AdvancedFilter>> = {}) {
  const onApply = vi.fn();
  const onCancel = vi.fn();
  const user = userEvent.setup();
  const view = render(
    <AdvancedFilter fields={fields} onApply={onApply} onCancel={onCancel} {...props} />,
  );
  return { onApply, onCancel, user, view };
}

/** Makes the rule at `index` read "Status is <text>". */
async function fillStatus(user: User, index: number, text: string) {
  await user.selectOptions(nth(screen.getAllByLabelText("Field"), index), "status");
  await user.type(nth(screen.getAllByLabelText("Value"), index), text);
}

describe("advanced filter editor", () => {
  it("starts on one starter row with no Remove button, and says why Apply is unavailable", () => {
    setup();
    expect(screen.getAllByLabelText("Field")).toHaveLength(1);
    expect(screen.queryByRole("button", { name: "Remove condition" })).toBeNull();
    expect(isUnavailable(apply())).toBe(true);
    expect(screen.getByText("Complete the condition to apply.")).toBeTruthy();
  });

  it("applies the finished tree, and only when asked", async () => {
    const { onApply, user } = setup();
    await fillStatus(user, 0, "Active");
    expect(onApply).not.toHaveBeenCalled();
    expect(isUnavailable(apply())).toBe(false);
    await user.click(apply());
    expect(onApply).toHaveBeenCalledTimes(1);
    const tree = onApply.mock.calls[0]?.[0] as FilterTree;
    expect(firstRule(tree)).toMatchObject({ field: "status", operator: "is", values: ["Active"] });
  });

  it("offers Add nested filter only after the first rule is complete, and not while another is unfinished", async () => {
    const { user } = setup();
    expect(screen.queryByRole("button", { name: "Add nested filter" })).toBeNull();
    await fillStatus(user, 0, "Active");
    await user.click(screen.getByRole("button", { name: "Add nested filter" }));
    expect(screen.getAllByLabelText("Field")).toHaveLength(2);
    const again = screen.getByRole("button", { name: "Add nested filter" });
    expect(isUnavailable(again)).toBe(true);
    await user.click(again);
    expect(screen.getAllByLabelText("Field")).toHaveLength(2);
    expect(screen.getByText("Finish the current condition first.")).toBeTruthy();
  });

  it("adds a new filter group only when every rule is finished", async () => {
    const { user } = setup();
    expect(isUnavailable(screen.getByRole("button", { name: "Add filter" }))).toBe(true);
    await fillStatus(user, 0, "Active");
    await user.click(screen.getByRole("button", { name: "Add filter" }));
    expect(screen.getAllByLabelText("Field")).toHaveLength(2);
    expect(isUnavailable(screen.getByRole("button", { name: "Add filter" }))).toBe(true);
  });

  it("shows Clear all from two rules and resets only the draft", async () => {
    const { onApply, user } = setup();
    expect(screen.queryByRole("button", { name: "Clear all" })).toBeNull();
    await fillStatus(user, 0, "Active");
    await user.click(screen.getByRole("button", { name: "Add nested filter" }));
    await user.click(screen.getByRole("button", { name: "Clear all" }));
    expect(screen.getAllByLabelText("Field")).toHaveLength(1);
    expect(screen.queryByRole("button", { name: "Clear all" })).toBeNull();
    expect(onApply).not.toHaveBeenCalled();
  });

  it("closes straight away when nothing has changed", async () => {
    const { onCancel, user } = setup();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("asks before discarding edits, and keeps them when the person keeps editing", async () => {
    const { onCancel, user } = setup();
    await user.selectOptions(nth(screen.getAllByLabelText("Field"), 0), "status");
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByRole("alertdialog", { name: "Discard your filter changes?" })).toBeTruthy();
    expect(onCancel).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Keep editing" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await user.click(screen.getByRole("button", { name: "Discard changes" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("Escape asks before discarding edits, and a second Escape returns to editing", async () => {
    const { onCancel, user } = setup();
    await fillStatus(user, 0, "Active");
    await user.keyboard("{Escape}");
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("Ctrl+Enter applies once the rule is finished", async () => {
    const { onApply, user } = setup();
    await fillStatus(user, 0, "Active");
    await user.keyboard("{Control>}{Enter}{/Control}");
    expect(onApply).toHaveBeenCalledTimes(1);
  });

  it("shows the range error under the field and keeps Apply unavailable", () => {
    setup({ applied: one("phq9", "at-least", ["30"]) });
    expect(screen.getByText("Enter a whole number from 0 to 27.")).toBeTruthy();
    expect(isUnavailable(apply())).toBe(true);
  });

  it("names every control and leaks no raw values", () => {
    const { view } = setup({ applied: one("phq9", "between", ["5", "12"]) });
    expectInteractivesAreNamed(view);
    expectNoLeakedValues(view);
  });
});

itMeetsTheContract("AdvancedFilter", () => (
  <AdvancedFilter fields={fields} onApply={() => undefined} />
));
