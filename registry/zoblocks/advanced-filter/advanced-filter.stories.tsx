import type { Meta, StoryObj } from "@zoblocks/component-meta";
import { expect, within } from "../../../test/story-kit";
import userEvent from "@testing-library/user-event";
import {
  AdvancedFilter,
  addRule,
  emptyTree,
  type FilterField,
  type FilterTree,
} from "./advanced-filter";

const fields: FilterField[] = [
  { id: "status", label: "Status", kind: "text" },
  { id: "phq9", label: "PHQ-9", kind: "measure", range: { min: 0, max: 27 } },
  { id: "next", label: "Next contact", kind: "date" },
];

function rule(
  field: "status" | "phq9" | "next",
  operator: "is" | "at-least",
  values: string[],
): FilterTree {
  const start = emptyTree();
  const group = start.groups[0];
  const current = group?.rules[0];
  if (!group || !current) throw new Error("empty tree has no starter rule");
  return { ...start, groups: [{ ...group, rules: [{ ...current, field, operator, values }] }] };
}

function nested(): FilterTree {
  const tree = rule("status", "is", ["Active"]);
  const groupId = tree.groups[0]?.id;
  if (!groupId) throw new Error("no group");
  return addRule(tree, groupId);
}
const meta: Meta<typeof AdvancedFilter> = {
  title: "Clinical/Advanced filter",
  component: AdvancedFilter,
  args: { fields, onApply: () => undefined },
};

export default meta;
type Story = StoryObj<typeof AdvancedFilter>;

export const EmptyStarterRow: Story = {
  name: "Empty starter row",
  parameters: { state: "Empty starter row" },
};

export const IncompleteRule: Story = {
  name: "Incomplete rule, Apply unavailable",
  parameters: { state: "Incomplete rule, Apply unavailable" },
  args: { applied: rule("status", "is", []) },
};

export const ValidDraft: Story = {
  name: "Valid draft, Apply available",
  parameters: { state: "Valid draft, Apply available" },
  play: async ({ canvasElement }) => {
    const user = userEvent.setup();
    const canvas = within(canvasElement);
    await user.selectOptions(canvas.getByLabelText("Field"), "status");
    await user.type(canvas.getByLabelText("Value"), "Active");
    expect(canvas.getByRole("button", { name: "Apply" }).getAttribute("aria-disabled")).toBe(
      "false",
    );
  },
};

export const NestedRows: Story = {
  name: "Nested rows inside a group",
  parameters: { state: "Nested rows inside a group" },
  args: { applied: nested() },
};

export const InvalidValue: Story = {
  name: "Invalid value, error stated under the field",
  parameters: { state: "Invalid value, error stated under the field" },
  args: { applied: rule("phq9", "at-least", ["30"]) },
  play: async ({ canvasElement }) => {
    expect(canvasElement.textContent).toContain("Enter a whole number from 0 to 27.");
  },
};

export const ReopenedClean: Story = {
  name: "Applied filter, editor reopened clean",
  parameters: { state: "Applied filter, editor reopened clean" },
  args: { applied: rule("status", "is", ["Active"]) },
  play: async ({ canvasElement }) => {
    const apply = within(canvasElement).getByRole("button", { name: "Apply" });
    expect(apply.getAttribute("aria-disabled")).toBe("true");
    expect(canvasElement.textContent).toContain("Change a rule to apply.");
  },
};

export const DiscardGuard: Story = {
  name: "Cancel with edits, discard guard",
  parameters: { state: "Cancel with edits, discard guard" },
  play: async ({ canvasElement }) => {
    const user = userEvent.setup();
    const canvas = within(canvasElement);
    await user.selectOptions(canvas.getByLabelText("Field"), "status");
    await user.click(canvas.getByRole("button", { name: "Cancel" }));
    expect(canvas.getByRole("alertdialog", { name: "Discard your filter changes?" })).toBeTruthy();
  },
};
