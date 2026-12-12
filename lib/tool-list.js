/**
 * Read the tools visible in the caller's scope.
 *
 * DSH 0.2 exposed the listing as `tools.schemas()`; 0.3 keeps only `getAll()`,
 * which returns full definitions rather than schema-only entries. Prefer the
 * former when the host has both, and fall back so the projection keeps working
 * on a host that only ships the older API.
 */
export function listVisibleTools(tools, scope) {
    if (typeof tools.getAll === 'function') {
        return tools.getAll(scope);
    }
    return tools.schemas(scope);
}
//# sourceMappingURL=tool-list.js.map