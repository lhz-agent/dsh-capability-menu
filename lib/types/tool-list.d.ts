import type { Context } from '@deepseek-ai/cordis';
type Tools = Context['tools'];
type ToolSource = Tools['getAll'];
type ToolScope = Parameters<ToolSource>[0];
type ToolSummary = Pick<ReturnType<ToolSource>[number], 'name' | 'description' | 'parameters'>;
/**
 * Hosts older than 0.3 list the same projection as `schemas()`, which returns
 * schema-only entries. The projection reads names, descriptions and parameter
 * schemas, so the two shapes are interchangeable for it.
 */
type LegacyToolSource = (scope?: ToolScope) => readonly ToolSummary[];
/** Either the current `getAll()` listing or the older `schemas()` one. */
export type ToolListing = Pick<Tools, 'getAll'> | {
    schemas: LegacyToolSource;
};
/**
 * Read the tools visible in the caller's scope.
 *
 * DSH 0.2 exposed the listing as `tools.schemas()`; 0.3 keeps only `getAll()`,
 * which returns full definitions rather than schema-only entries. Prefer the
 * former when the host has both, and fall back so the projection keeps working
 * on a host that only ships the older API.
 */
export declare function listVisibleTools(tools: ToolListing, scope?: ToolScope): readonly ToolSummary[];
export {};
//# sourceMappingURL=tool-list.d.ts.map