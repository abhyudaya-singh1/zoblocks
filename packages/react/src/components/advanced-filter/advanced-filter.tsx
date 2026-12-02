"use client";

// GENERATED FILE — DO NOT EDIT.
//
// Produced by `pnpm gen` from each component's *.meta.ts.
// Edit the metadata, then re-run. CI fails if this file is stale.
//
// See content/decisions/0004-generated-component-metadata.md
//
// Generated from registry/zoblocks/advanced-filter/advanced-filter.tsx. Edit that file, not this one.
/**
 * AdvancedFilter — one line saying what this renders.
 *
 * Then the paragraph that matters: the specific failure this component exists
 * to prevent. Not what it looks like — what goes wrong without it.
 */

import * as React from "react";
import { cn } from "../../lib/utils";
export type Connector = "and" | "or";
export type FieldKind = "text" | "measure" | "date";
export type Operator =
  | "is"
  | "is-not" // text, date. With 2+ values the label reads "is any of" / "is none of"
  | "at-least"
  | "below"
  | "between" // measure ("between" also covers date ranges)
  | "has-no-value";

/** Supplied by the host app: the columns the user can filter on. */
export interface FilterField {
  id: string;
  label: string;
  kind: FieldKind;
  /** Whole-number bounds for a measure, e.g. PHQ-9 is 0 to 27. */
  range?: { min: number; max: number };
}

export interface Rule {
  id: string;
  field: string | null; // null = the empty starter row
  operator: Operator | null;
  values: string[]; // "between" holds [from, to]; dates as ISO "YYYY-MM-DD"
}

/** One grey surface: rules[0] is the "Where" row, the rest are nested rows. */
export interface Group {
  id: string;
  connector: Connector; // joins the rules inside this surface
  rules: Rule[];
}

export interface FilterTree {
  connector: Connector; // joins the groups (the outer And/Or)
  groups: Group[];
}

/** Error codes, not sentences: the component turns them into text through @zoblocks/intl. */
export type RuleError = "not-whole-number" | "out-of-range" | "range-order";

let seq = 0;
const newId = (prefix: string) => `${prefix}-${++seq}`;

export function emptyRule(): Rule {
  return { id: newId("rule"), field: null, operator: null, values: [] };
}

export function emptyTree(): FilterTree {
  return {
    connector: "and",
    groups: [{ id: newId("group"), connector: "and", rules: [emptyRule()] }],
  };
}

export function operatorsFor(kind: FieldKind): Operator[] {
  switch (kind) {
    case "text":
      return ["is", "is-not"];
    case "measure":
      return ["at-least", "below", "between", "has-no-value"];
    case "date":
      return ["is", "between", "has-no-value"];
  }
}

/** Does the rule have everything it needs to be applied? */
export function isRuleComplete(rule: Rule): boolean {
  if (!rule.field || !rule.operator) return false;
  switch (rule.operator) {
    case "has-no-value":
      return true;
    case "between":
      return rule.values.length === 2 && rule.values.every((v) => v !== "");
    case "at-least":
    case "below":
      return rule.values.length === 1 && rule.values[0] !== "";
    default:
      return rule.values.length >= 1;
  }
}

/** What is wrong with a complete rule's values, or null if nothing is. */
export function validateRule(rule: Rule, field: FilterField | undefined): RuleError | null {
  if (!field || !isRuleComplete(rule)) return null;

  if (field.kind === "measure" && rule.operator !== "has-no-value") {
    const nums = rule.values.map(Number);
    const range = field.range;
    if (nums.some((n) => !Number.isInteger(n))) return "not-whole-number";
    if (range && nums.some((n) => n < range.min || n > range.max)) return "out-of-range";
    const [from, to] = nums;
    if (rule.operator === "between" && from !== undefined && to !== undefined && from >= to) {
      return "range-order";
    }
  }

  if (field.kind === "date" && rule.operator === "between") {
    const [start, end] = rule.values;
    // ISO dates compare correctly as strings. Ending on the start date is allowed.
    if (start !== undefined && end !== undefined && start > end) return "range-order";
  }
  return null;
}
const allRules = (tree: FilterTree): Rule[] => tree.groups.flatMap((g) => g.rules);

/** The first rule still blocking Apply: either incomplete or invalid. Null means the tree can be applied. */
export function firstBlockingRule(tree: FilterTree, fields: FilterField[]): Rule | null {
  const byId = new Map(fields.map((f) => [f.id, f]));
  return (
    allRules(tree).find(
      (r) => !isRuleComplete(r) || validateRule(r, byId.get(r.field ?? "")) !== null,
    ) ?? null
  );
}

/** The number on the "Advanced: N rules" chip. It counts rules, not groups or connectors. */
export function countRules(tree: FilterTree): number {
  return allRules(tree).length;
}

/** Content only, with no ids, so a re-cloned draft still compares equal to the applied tree. */
function signature(tree: FilterTree): string {
  return JSON.stringify([
    tree.connector,
    tree.groups.map((g) => [g.connector, g.rules.map((r) => [r.field, r.operator, r.values])]),
  ]);
}

/** Apply is available only when every rule is usable and the draft differs from what is applied. */
export function canApply(
  draft: FilterTree,
  applied: FilterTree | null,
  fields: FilterField[],
): boolean {
  if (firstBlockingRule(draft, fields) !== null) return false;
  return applied === null || signature(draft) !== signature(applied);
}

export interface AdvancedFilterProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Document every prop here. This is the only place the contract is written;
   *  the docs prop table is extracted from it. */
  placeholder?: string;
}

export function AdvancedFilter({ placeholder, className, ...props }: AdvancedFilterProps) {
  return (
    <div className={cn("text-[var(--zb-text)]", className)} {...props}>
      {placeholder}
    </div>
  );
}
