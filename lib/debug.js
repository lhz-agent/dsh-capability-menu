import { appendFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
/**
 * Where the admission layer records what it did. Diagnostic only: the file is
 * appended to when `DSH_CAPABILITY_MENU_DEBUG_LOG` names a path, and otherwise
 * sits in the system temp directory. Nothing here is load-bearing — a failed
 * write must never break a step.
 */
export function debugPath() {
    const override = process.env.DSH_CAPABILITY_MENU_DEBUG_LOG;
    if (override !== undefined && override !== '')
        return override;
    return join(tmpdir(), 'dsh-capability-menu-admission.log');
}
export function debug(line) {
    try {
        appendFileSync(debugPath(), `${new Date().toISOString()} ${line}\n`);
    }
    catch {
        // diagnostics must never break the step
    }
}
//# sourceMappingURL=debug.js.map