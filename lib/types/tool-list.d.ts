import type { Context } from '@deepseek-ai/cordis';
type ToolSource = Context['tools']['getAll'];
type ToolScope = Parameters<ToolSource>[0];
type ToolSummary = Pick<ReturnType<ToolSource>[number], 'name' | 'description' | 'parameters'>;
/**
 * Read the tools visible in the caller's scope.
 *
 * DSH 0.2 exposed the same listing as `tools.schemas()`; 0.3 keeps only
 * `getAll()`, which returns full definitions rather than schema-only entries.
 * The projection never needed the host's schema shape, so the newer listing is
 * a strict superset for our purposes.
 */
export declare function listVisibleTools(tools: Pick<Context['tools'], 'getAll'>, scope?: ToolScope): readonly ToolSummary[];
export {};
//# sourceMappingURL=tool-list.d.ts.map