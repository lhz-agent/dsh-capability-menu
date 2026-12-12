/**
 * Read the tools visible in the caller's scope.
 *
 * DSH 0.2 exposed the same listing as `tools.schemas()`; 0.3 keeps only
 * `getAll()`, which returns full definitions rather than schema-only entries.
 * The projection never needed the host's schema shape, so the newer listing is
 * a strict superset for our purposes.
 */
export function listVisibleTools(tools, scope) {
    return tools.getAll(scope);
}
//# sourceMappingURL=tool-list.js.map