import { appendFileSync } from 'node:fs';
/**
 * Admission diagnostics. Opt-in: nothing is written unless
 * `DSH_CAPABILITY_MENU_DEBUG_LOG` names a target file, so a normal install
 * never grows a log. Set it (to any path, e.g. a file in the system temp
 * directory) when a tool or skill fails to be projected where the policy says
 * it should be, and the admission layer will record every decision.
 */
export function debugTarget() {
    const override = process.env.DSH_CAPABILITY_MENU_DEBUG_LOG;
    if (override === undefined || override === '')
        return undefined;
    return override;
}
export function debug(line) {
    const target = debugTarget();
    if (target === undefined)
        return;
    try {
        appendFileSync(target, `${new Date().toISOString()} ${line}\n`);
    }
    catch {
        // diagnostics must never break the step
    }
}
//# sourceMappingURL=debug.js.map