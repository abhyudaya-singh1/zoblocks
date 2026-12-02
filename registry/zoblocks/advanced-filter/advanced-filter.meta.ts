import { defineComponentMeta } from "@zoblocks/component-meta";

export default defineComponentMeta({
  name: "advanced-filter",
  title: "Advanced Filter",
  tier: "free",
  // Starts experimental: it ships from @zoblocks/react/experimental and may
  // break in any minor until it is promoted. See ADR 0006.
  status: "experimental",
  since: "0.0.0",
  layer: "clinical",

  summary: "A two-level And/Or rule editor that builds a filter and hands it to the host to apply.",
  description:
    "Edits a draft filter of rules grouped on two levels, checks each rule, and emits the finished rule tree on Apply. It never runs the filter: the host evaluates it and decides how restricted records are handled.",
  rationale:
    "A filter that quietly drops or mismatches records is a safety problem, not a styling one. This editor keeps the draft apart from the applied filter, so nothing in the list changes until Apply, and it says in words when a rule is incomplete or invalid instead of applying half a rule. It does not evaluate rows, fetch, or decide what a restricted record means. That stays with the host, which is why DataGrid renders the predicate but never composes one.",

  categories: ["Clinical"],
  fhir: [],

  // Every state this renders explicitly. Keep this list equal to the stories.
  states: [
    "Empty starter row",
    "Incomplete rule, Apply unavailable",
    "Valid draft, Apply available",
    "Nested rows inside a group",
    "Invalid value, error stated under the field",
    "Applied filter, editor reopened clean",
    "Cancel with edits, discard guard",
  ],

  a11y: [
    {
      label: "Apply is unavailable, not disabled",
      detail:
        "Apply uses aria-disabled so it stays focusable, and the reason is stated: Complete the condition to apply. A disabled button would give a keyboard user no way to find out why.",
    },
    {
      label: "Every control has a name",
      detail:
        "Field, operator and value each have an accessible name, and the delete button is named Remove condition with no row number, so the name does not change when a row moves.",
    },
    {
      label: "Errors are text, not colour",
      detail:
        "A value that fails validation, such as a score above 27 or an end date before the start, is stated in words under its field.",
    },
    {
      label: "Keyboard",
      detail:
        "Ctrl or Cmd with Enter applies. Escape closes an open picker first, and otherwise cancels, asking before it discards edits. Focus moves to the first control on open and returns to the trigger on close.",
    },
  ],

  guidance: {
    use: [
      "Letting a person combine several conditions with And and Or on a list the host filters.",
      "When the host, not the component, owns the query and the rules about restricted records.",
      "When the grid must not change until the person presses Apply. The editor keeps a draft and emits a tree only then.",
    ],
    avoid: [
      "A single one-column filter. A plain control on the column is lighter.",
      "Evaluating or fetching rows in the component. It emits a rule tree and the host applies it.",
    ],
  },

  limitations: [
    "Two levels only. A group holds rules, and a group cannot hold another group.",
    "It emits a rule tree and does not evaluate it. The host runs the filter and handles restricted records.",
    "No drag to reorder and no AI-drafted rules. The AI row, if shown, is a disabled placeholder.",
  ],
  related: ["data-grid"],

  dependencies: ["clsx", "tailwind-merge"],
  registryDependencies: ["utils", "tokens"],

  usage: `import { AdvancedFilter } from "@/components/zoblocks/advanced-filter";

<AdvancedFilter fields={fields} value={applied} onApply={setApplied} />`,
});
