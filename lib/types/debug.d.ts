/**
 * Admission diagnostics. Opt-in: nothing is written unless
 * `DSH_CAPABILITY_MENU_DEBUG_LOG` names a target file, so a normal install
 * never grows a log. Set it (to any path, e.g. a file in the system temp
 * directory) when a tool or skill fails to be projected where the policy says
 * it should be, and the admission layer will record every decision.
 */
export declare function debugTarget(): string | undefined;
export declare function debug(line: string): void;
//# sourceMappingURL=debug.d.ts.map