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
