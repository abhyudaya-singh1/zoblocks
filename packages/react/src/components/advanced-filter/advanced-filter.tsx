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
  /** The values a person can pick for a text field. Without it the editor shows a plain text box. */
  options?: FilterOption[];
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

/** @internal */
export function emptyRule(): Rule {
  return { id: newId("rule"), field: null, operator: null, values: [] };
}

export function emptyTree(): FilterTree {
  return {
    connector: "and",
    groups: [{ id: newId("group"), connector: "and", rules: [emptyRule()] }],
  };
}

/** @internal */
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

/**
 * Does the rule have everything it needs to be applied?
 * @internal
 */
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

/**
 * What is wrong with a complete rule's values, or null if nothing is.
 * @internal
 */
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

/**
 * The first rule still blocking Apply: either incomplete or invalid. Null means the tree can be applied.
 * @internal
 */
export function firstBlockingRule(tree: FilterTree, fields: FilterField[]): Rule | null {
  const byId = new Map(fields.map((f) => [f.id, f]));
  return (
    allRules(tree).find(
      (r) => !isRuleComplete(r) || validateRule(r, byId.get(r.field ?? "")) !== null,
    ) ?? null
  );
}

/**
 * The number on the "Advanced: N rules" chip. It counts rules, not groups or connectors.
 * @internal
 */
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

/**
 * Apply is available only when every rule is usable and the draft differs from what is applied.
 * @internal
 */
export function canApply(
  draft: FilterTree,
  applied: FilterTree | null,
  fields: FilterField[],
): boolean {
  if (firstBlockingRule(draft, fields) !== null) return false;
  return applied === null || signature(draft) !== signature(applied);
}
const mapRules = (tree: FilterTree, fn: (rule: Rule) => Rule): FilterTree => ({
  ...tree,
  groups: tree.groups.map((g) => ({ ...g, rules: g.rules.map(fn) })),
});

/**
 * Picking a field resets the rest of the rule: the first operator for its kind, no values.
 * @internal
 */
export function changeField(tree: FilterTree, ruleId: string, field: FilterField): FilterTree {
  const operator = operatorsFor(field.kind)[0] ?? null;
  return mapRules(tree, (r) =>
    r.id === ruleId ? { ...r, field: field.id, operator, values: [] } : r,
  );
}

/**
 * A new operator may need a different number of values, so the old ones are cleared.
 * @internal
 */
export function changeOperator(tree: FilterTree, ruleId: string, operator: Operator): FilterTree {
  return mapRules(tree, (r) => (r.id === ruleId ? { ...r, operator, values: [] } : r));
}

/** @internal */
export function setValues(tree: FilterTree, ruleId: string, values: string[]): FilterTree {
  return mapRules(tree, (r) => (r.id === ruleId ? { ...r, values } : r));
}

/**
 * "Add nested filter": a new empty rule at the end of one group.
 * @internal
 */
export function addRule(tree: FilterTree, groupId: string): FilterTree {
  return {
    ...tree,
    groups: tree.groups.map((g) =>
      g.id === groupId ? { ...g, rules: [...g.rules, emptyRule()] } : g,
    ),
  };
}

/**
 * "Add filter": a new group with one empty rule.
 * @internal
 */
export function addGroup(tree: FilterTree): FilterTree {
  const group: Group = { id: newId("group"), connector: "and", rules: [emptyRule()] };
  return { ...tree, groups: [...tree.groups, group] };
}

/**
 * Removes a rule. An emptied group goes with it, and the last rule left becomes the starter row.
 * @internal
 */
export function removeRule(tree: FilterTree, ruleId: string): FilterTree {
  if (countRules(tree) <= 1) return emptyTree();
  const groups = tree.groups
    .map((g) => ({ ...g, rules: g.rules.filter((r) => r.id !== ruleId) }))
    .filter((g) => g.rules.length > 0);
  return { ...tree, groups };
}

/** @internal */
export function setConnector(tree: FilterTree, connector: Connector): FilterTree {
  return { ...tree, connector };
}

/** @internal */
export function setGroupConnector(
  tree: FilterTree,
  groupId: string,
  connector: Connector,
): FilterTree {
  return { ...tree, groups: tree.groups.map((g) => (g.id === groupId ? { ...g, connector } : g)) };
}

/** One pickable value for a text field. */
export interface FilterOption {
  value: string;
  label: string;
  /** How many records carry this value. Leave it out when the host cannot know. */
  count?: number;
  /** True for a value that states absence, such as "Not recorded". It is listed apart. */
  absent?: boolean;
}

/** Every word the editor shows. Pass a translated set; any key you leave out keeps its English default. */
export interface AdvancedFilterLabels {
  title: string;
  description: string;
  where: string;
  and: string;
  or: string;
  field: string;
  operator: string;
  value: string;
  from: string;
  to: string;
  pickField: string;
  removeCondition: string;
  noValueGroup: string;
  isAnyOf: string;
  isNoneOf: string;
  operators: Record<Exclude<Operator, "has-no-value">, string>;
  /** "has no value", worded for what the field holds. */
  noValueOperator: Record<FieldKind, string>;
  /** {min} and {max} are replaced with the field's range. */
  errors: Record<RuleError, string>;

  dateRangeOrder: string;
  connector: string;
  apply: string;
  cancel: string;
  /** Why Apply is unavailable while a rule is unfinished or invalid. */
  completeToApply: string;
  /** Why Apply is unavailable when nothing differs from the applied filter. */
  noChanges: string;
  addFilter: string;
  addNestedFilter: string;
  clearAll: string;
  /** {field} is replaced with the name of the field whose rule is unfinished. */
  finishRule: string;
  finishCondition: string;
  discardTitle: string;
  keepEditing: string;
  discard: string;
}

const DEFAULT_LABELS: AdvancedFilterLabels = {
  title: "Advanced filter",
  description: "Show only clients who match these rules.",
  where: "Where",
  and: "and",
  or: "or",
  field: "Field",
  operator: "Operator",
  value: "Value",
  from: "From",
  to: "To",
  pickField: "Select field",
  removeCondition: "Remove condition",
  noValueGroup: "No value",
  isAnyOf: "is any of",
  isNoneOf: "is none of",
  operators: {
    is: "is",
    "is-not": "is not",
    "at-least": "is at least (≥)",
    below: "is below (<)",
    between: "is between",
  },
  noValueOperator: { text: "has no value", measure: "has no score", date: "has no date" },
  errors: {
    "not-whole-number": "Enter a whole number.",
    "out-of-range": "Enter a whole number from {min} to {max}.",
    "range-order": "The first value must be lower than the second.",
  },
  dateRangeOrder: "The end date must be on or after the start date.",
  connector: "Join with",
  apply: "Apply",
  cancel: "Cancel",
  completeToApply: "Complete the condition to apply.",
  noChanges: "Change a rule to apply.",
  addFilter: "Add filter",
  addNestedFilter: "Add nested filter",
  clearAll: "Clear all",
  finishRule: "Finish the rule for {field} first.",
  finishCondition: "Finish the current condition first.",
  discardTitle: "Discard your filter changes?",
  keepEditing: "Keep editing",
  discard: "Discard changes",
};
const CONTROL =
  "h-9 rounded-[var(--zb-radius-sm)] border border-[color:var(--zb-border)] bg-[var(--zb-bg)] px-2 text-sm text-[color:var(--zb-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--zb-focus-ring)]";

function setAt(values: string[], index: number, next: string): string[] {
  const out = [...values];
  while (out.length <= index) out.push("");
  out[index] = next;
  return out;
}

function operatorLabel(
  op: Operator,
  kind: FieldKind,
  count: number,
  selected: boolean,
  labels: AdvancedFilterLabels,
): string {
  if (op === "has-no-value") return labels.noValueOperator[kind];
  if (selected && count >= 2 && op === "is") return labels.isAnyOf;
  if (selected && count >= 2 && op === "is-not") return labels.isNoneOf;
  return labels.operators[op];
}

function errorText(
  error: RuleError,
  field: FilterField | undefined,
  labels: AdvancedFilterLabels,
): string {
  if (error === "range-order" && field?.kind === "date") return labels.dateRangeOrder;
  const text = labels.errors[error];
  const range = field?.range;
  return range
    ? text.replace("{min}", String(range.min)).replace("{max}", String(range.max))
    : text;
}

interface ValueControlProps {
  rule: Rule;
  field: FilterField;
  labels: AdvancedFilterLabels;
  describedBy: string | undefined;
  onValues: (values: string[]) => void;
}

function ValueControl({ rule, field, labels, describedBy, onValues }: ValueControlProps) {
  const { operator } = rule;
  if (operator === null || operator === "has-no-value") return null;
  const invalid = describedBy ? true : undefined;

  if (field.kind === "text") {
    const options = field.options;
    if (!options) {
      return (
        <input
          type="text"
          aria-label={labels.value}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          className={CONTROL}
          value={rule.values[0] ?? ""}
          onChange={(e) => onValues(e.target.value === "" ? [] : [e.target.value])}
        />
      );
    }
    const toggle = (value: string) =>
      onValues(
        rule.values.includes(value)
          ? rule.values.filter((v) => v !== value)
          : [...rule.values, value],
      );
    const renderOption = (o: FilterOption) => (
      <label key={o.value} className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={rule.values.includes(o.value)}
          onChange={() => toggle(o.value)}
        />
        <span className={o.absent ? "italic text-[color:var(--zb-absent-fg)]" : undefined}>
          {o.label}
        </span>
        {o.count === undefined ? null : (
          <span className="ms-auto tabular-nums text-[color:var(--zb-text-muted)]">{o.count}</span>
        )}
      </label>
    );
    const absent = options.filter((o) => o.absent);
    return (
      <fieldset aria-describedby={describedBy} className="m-0 flex flex-col gap-1 border-0 p-0">
        <legend className="sr-only">{labels.value}</legend>
        {options.filter((o) => !o.absent).map(renderOption)}
        {absent.length > 0 ? (
          <>
            <p className="mt-1 text-xs text-[color:var(--zb-text-muted)]">{labels.noValueGroup}</p>
            {absent.map(renderOption)}
          </>
        ) : null}
      </fieldset>
    );
  }

  const slots = operator === "between" ? (["from", "to"] as const) : (["value"] as const);
  const isNumber = field.kind === "measure";
  return (
    <div className="flex flex-wrap items-center gap-2">
      {slots.map((slot, i) => (
        <input
          key={slot}
          type={isNumber ? "number" : "date"}
          {...(isNumber
            ? {
                inputMode: "numeric" as const,
                step: 1,
                min: field.range?.min,
                max: field.range?.max,
              }
            : {})}
          aria-label={labels[slot]}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          className={cn(CONTROL, "w-36")}
          value={rule.values[i] ?? ""}
          onChange={(e) => onValues(setAt(rule.values, i, e.target.value))}
        />
      ))}
    </div>
  );
}

interface RuleRowProps {
  rule: Rule;
  fields: FilterField[];
  labels: AdvancedFilterLabels;
  /** The first cell: "Where", an And/Or select, or a plain word. */
  lead: React.ReactNode;
  onField: (field: FilterField) => void;
  onOperator: (operator: Operator) => void;
  onValues: (values: string[]) => void;
  onRemove: () => void;
  /** False for the starter row, which has nothing to remove. */
  removable?: boolean;
}

function RuleRow({
  rule,
  fields,
  labels,
  lead,
  onField,
  onOperator,
  onValues,
  onRemove,
  removable = true,
}: RuleRowProps) {
  const errorId = `${React.useId()}-error`;
  const field = fields.find((f) => f.id === rule.field);
  const error = validateRule(rule, field);
  const operators = field ? operatorsFor(field.kind) : [];

  return (
    <div className="flex flex-wrap items-start gap-2">
      <div className="w-[4.25rem] shrink-0 pt-1.5 text-sm text-[color:var(--zb-text-muted)]">
        {lead}
      </div>
      <select
        aria-label={labels.field}
        className={cn(CONTROL, "w-[11.5rem]")}
        value={rule.field ?? ""}
        onChange={(e) => {
          const next = fields.find((f) => f.id === e.target.value);
          if (next) onField(next);
        }}
      >
        {rule.field === null ? (
          <option value="" disabled>
            {labels.pickField}
          </option>
        ) : null}
        {fields.map((f) => (
          <option key={f.id} value={f.id}>
            {f.label}
          </option>
        ))}
      </select>
      <select
        aria-label={labels.operator}
        disabled={!field}
        className={cn(CONTROL, "w-[8.5rem]")}
        value={rule.operator ?? ""}
        onChange={(e) => {
          const next = operators.find((o) => o === e.target.value);
          if (next) onOperator(next);
        }}
      >
        {rule.operator === null ? (
          <option value="" disabled>
            {labels.operator}
          </option>
        ) : null}
        {field
          ? operators.map((o) => (
              <option key={o} value={o}>
                {operatorLabel(o, field.kind, rule.values.length, o === rule.operator, labels)}
              </option>
            ))
          : null}
      </select>
      <div className="min-w-[15rem] flex-1">
        {field ? (
          <ValueControl
            rule={rule}
            field={field}
            labels={labels}
            describedBy={error ? errorId : undefined}
            onValues={onValues}
          />
        ) : null}
        {error ? (
          <p id={errorId} className="mt-1 text-sm text-[color:var(--zb-alert-critical-fg)]">
            {errorText(error, field, labels)}
          </p>
        ) : null}
      </div>
      {removable ? (
        <button
          type="button"
          aria-label={labels.removeCondition}
          className={cn(CONTROL, "w-9 px-0 text-center")}
          onClick={onRemove}
        >
          <span aria-hidden="true">×</span>
        </button>
      ) : (
        <span aria-hidden="true" className="w-9" />
      )}
    </div>
  );
}
export interface AdvancedFilterProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The columns a person can filter on. */
  fields: FilterField[];
  /** The filter currently applied to the grid, or null when there is none. */
  applied?: FilterTree | null;
  /** Called with the finished tree when the person presses Apply. Nothing else changes the grid. */
  onApply: (tree: FilterTree) => void;
  /** Called when the person closes the editor without applying. */
  onCancel?: () => void;
  /** Words the editor shows. Any key you leave out keeps its English default. */
  labels?: Partial<AdvancedFilterLabels>;
}

export function AdvancedFilter({
  fields,
  applied = null,
  onApply,
  onCancel,
  labels: labelOverrides,
  className,
  ...props
}: AdvancedFilterProps) {
  const labels: AdvancedFilterLabels = { ...DEFAULT_LABELS, ...labelOverrides };
  const [draft, setDraft] = React.useState<FilterTree>(() => applied ?? emptyTree());
  const reasonId = React.useId();
  const addReasonId = React.useId();
  const rootRef = React.useRef<HTMLDivElement>(null);
  const keepRef = React.useRef<HTMLButtonElement>(null);
  const discardId = React.useId();
  const [confirming, setConfirming] = React.useState(false);

  const connectorSelect = (value: Connector, onChange: (next: Connector) => void) => (
    <select
      aria-label={labels.connector}
      className={cn(CONTROL, "w-full")}
      value={value}
      onChange={(e) => onChange(e.target.value === "or" ? "or" : "and")}
    >
      <option value="and">{labels.and}</option>
      <option value="or">{labels.or}</option>
    </select>
  );
  const connectorWord = (value: Connector) => (value === "and" ? labels.and : labels.or);
  /** First item reads "Where", the second gets the And/Or select, later ones a plain word. */
  const leadAt = (index: number, connector: Connector, onChange: (next: Connector) => void) =>
    index === 0
      ? labels.where
      : index === 1
        ? connectorSelect(connector, onChange)
        : connectorWord(connector);

  const blocking = firstBlockingRule(draft, fields);
  const blocked = blocking !== null;
  const blockedReason = blocking
    ? blocking.field
      ? labels.finishRule.replace(
          "{field}",
          fields.find((f) => f.id === blocking.field)?.label ?? "",
        )
      : labels.finishCondition
    : null;
  const canSubmit = canApply(draft, applied, fields);
  const dirty = signature(draft) !== signature(applied ?? emptyTree());

  const requestCancel = () => {
    if (dirty) setConfirming(true);
    else onCancel?.();
  };

  React.useEffect(() => {
    rootRef.current?.querySelector<HTMLElement>("select, input, button")?.focus();
  }, []);

  React.useEffect(() => {
    if (confirming) keepRef.current?.focus();
  }, [confirming]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape" && !(e.target instanceof HTMLSelectElement)) {
      e.preventDefault();
      if (confirming) setConfirming(false);
      else requestCancel();
    }
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && canSubmit && !confirming) {
      e.preventDefault();
      onApply(draft);
    }
  };

  return (
    <div
      role="group"
      aria-label={labels.title}
      className={cn("flex flex-col gap-3 text-[color:var(--zb-text)]", className)}
      ref={rootRef}
      data-zb-advanced-filter=""
      onKeyDown={handleKeyDown}
      {...props}
    >
      <div>
        <p className="text-base font-semibold">{labels.title}</p>
        <p className="text-sm text-[color:var(--zb-text-muted)]">{labels.description}</p>
      </div>
      <div className="flex max-h-80 flex-col gap-3 overflow-y-auto">
        {draft.groups.map((group, groupIndex) => (
          <div
            key={group.id}
            className="flex flex-col gap-2 rounded-[var(--zb-radius)] bg-[var(--zb-bg-subtle)] p-2"
          >
            {group.rules.map((rule, ruleIndex) => {
              const lead =
                ruleIndex === 0
                  ? leadAt(groupIndex, draft.connector, (next) =>
                      setDraft((t) => setConnector(t, next)),
                    )
                  : leadAt(ruleIndex, group.connector, (next) =>
                      setDraft((t) => setGroupConnector(t, group.id, next)),
                    );
              return (
                <RuleRow
                  key={rule.id}
                  rule={rule}
                  fields={fields}
                  labels={labels}
                  lead={lead}
                  onField={(f) => setDraft((t) => changeField(t, rule.id, f))}
                  onOperator={(o) => setDraft((t) => changeOperator(t, rule.id, o))}
                  onValues={(v) => setDraft((t) => setValues(t, rule.id, v))}
                  onRemove={() => setDraft((t) => removeRule(t, rule.id))}
                  removable={!(countRules(draft) === 1 && rule.field === null)}
                />
              );
            })}
            {isRuleComplete(group.rules[0] ?? emptyRule()) ? (
              <button
                type="button"
                aria-disabled={blocked}
                aria-describedby={blocked ? addReasonId : undefined}
                className={cn(
                  CONTROL,
                  "self-start px-3",
                  blocked && "cursor-not-allowed opacity-60",
                )}
                onClick={() => {
                  if (!blocked) setDraft((t) => addRule(t, group.id));
                }}
              >
                {labels.addNestedFilter}
              </button>
            ) : null}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-disabled={blocked}
          aria-describedby={blocked ? addReasonId : undefined}
          className={cn(CONTROL, "px-3", blocked && "cursor-not-allowed opacity-60")}
          onClick={() => {
            if (!blocked) setDraft((t) => addGroup(t));
          }}
        >
          {labels.addFilter}
        </button>
        {countRules(draft) >= 2 ? (
          <button
            type="button"
            className={cn(CONTROL, "px-3")}
            onClick={() => setDraft(emptyTree())}
          >
            {labels.clearAll}
          </button>
        ) : null}
        {blockedReason ? (
          <span id={addReasonId} className="text-sm text-[color:var(--zb-text-muted)]">
            {blockedReason}
          </span>
        ) : null}
      </div>
      {confirming ? (
        <div
          role="alertdialog"
          aria-labelledby={discardId}
          className="flex flex-wrap items-center gap-2 rounded-[var(--zb-radius)] border border-[color:var(--zb-border-strong)] bg-[var(--zb-bg-subtle)] p-2"
        >
          <p id={discardId} className="me-auto text-sm">
            {labels.discardTitle}
          </p>
          <button
            ref={keepRef}
            type="button"
            className={cn(CONTROL, "px-3")}
            onClick={() => setConfirming(false)}
          >
            {labels.keepEditing}
          </button>
          <button
            type="button"
            className={cn(CONTROL, "px-3")}
            onClick={() => {
              setConfirming(false);
              onCancel?.();
            }}
          >
            {labels.discard}
          </button>
        </div>
      ) : null}
      <div className="flex items-center justify-end gap-2">
        {!canSubmit ? (
          <span id={reasonId} className="me-auto text-sm text-[color:var(--zb-text-muted)]">
            {blocked ? labels.completeToApply : labels.noChanges}
          </span>
        ) : null}
        <button type="button" className={cn(CONTROL, "px-3")} onClick={requestCancel}>
          {labels.cancel}
        </button>
        <button
          type="button"
          aria-disabled={!canSubmit}
          aria-describedby={canSubmit ? undefined : reasonId}
          className={cn(
            CONTROL,
            "bg-[var(--zb-accent)] px-3 text-[color:var(--zb-text-on-accent)]",
            !canSubmit && "cursor-not-allowed opacity-60",
          )}
          onClick={() => {
            if (canSubmit) onApply(draft);
          }}
        >
          {labels.apply}
        </button>
      </div>
    </div>
  );
}
