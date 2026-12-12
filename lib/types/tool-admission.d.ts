import type { Context } from '@deepseek-ai/cordis';
import type { Agent } from '@deepseek-ai/dsh-agent';
/**
 * DSH 0.3 no longer exposes `tools.resolve()` as a projection point. A model
 * step declares exactly the entries `tools.getAll(agent)` returns, and direct
 * dispatch refuses anything the step did not declare, so the shared input for
 * prompt assembly and execution is now the Agent's own restriction layer.
 *
 * Denying a name on the Agent's context hides it from the step declaration
 * while leaving the registration — and therefore `meta_invoke`'s nested
 * execution — intact. Restrictions intersect across the scope chain, so a
 * child Agent inherits the mask and may tighten it, never loosen it.
 *
 * The mask is recomputed before every step: tier edits, tool additions and
 * preset switches all land on the next request without re-creating the Agent.
 */
export declare function installToolAdmission(ctx: Context, isResident: (name: string, agent: Agent) => boolean): boolean;
//# sourceMappingURL=tool-admission.d.ts.map