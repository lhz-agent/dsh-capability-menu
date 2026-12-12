/**
 * Where the admission layer records what it did. Diagnostic only: the file is
 * appended to when `DSH_CAPABILITY_MENU_DEBUG_LOG` names a path, and otherwise
 * sits in the system temp directory. Nothing here is load-bearing — a failed
 * write must never break a step.
 */
export declare function debugPath(): string;
export declare function debug(line: string): void;
//# sourceMappingURL=debug.d.ts.map