import type { Context } from '@deepseek-ai/cordis'
import type { Agent } from '@deepseek-ai/dsh-agent'

/**
 * Where the admission layer records what it did. Diagnostic only: the file is
 * appended to when `DSH_CAPABILITY_MENU_DEBUG_LOG` names a path, and otherwise
 * sits in the system temp directory. Nothing here is load-bearing — a failed
 * write must never break a step.
 */
function debugPath(): string | undefined {
  const override = typeof process === 'undefined' ? undefined : process.env.DSH_CAPABILITY_MENU_DEBUG_LOG
  if (override !== undefined && override !== '') return override
  try {
    // eslint-disable-next-line ts/no-require-imports
    const os = require('node:os') as typeof import('node:os')
    // eslint-disable-next-line ts/no-require-imports
    const path = require('node:path') as typeof import('node:path')
    return path.join(os.tmpdir(), 'dsh-capability-menu-admission.log')
  } catch {
    return undefined
  }
}

function debug(line: string): void {
  const target = debugPath()
  if (target === undefined) return
  try {
    // eslint-disable-next-line ts/no-require-imports
    const fs = require('node:fs') as typeof import('node:fs')
    fs.appendFileSync(target, `${new Date().toISOString()} ${line}\n`)
  } catch {
    // diagnostics must never break the step
  }
}

interface ToolLike { name: string }
interface ToolView {
  restrict?: (filter: { allow?: string[]; deny?: string[] }) => () => void
  getAll: (scope?: unknown) => readonly ToolLike[]
}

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
export function installToolAdmission(
  ctx: Context,
  isResident: (name: string, agent: Agent) => boolean,
): boolean {
  const root = ctx.tools as unknown as ToolView
  if (typeof root.restrict !== 'function' || typeof root.getAll !== 'function') {
    debug('install: root tools view unusable')
    return false
  }

  const mounted = new WeakMap<Agent, { key: string; lift: () => void }>()
  /**
   * Names each Agent has been offered so far. The first sync records the full
   * view before any mask exists; later syncs only add. Reading the Agent view
   * alone would shrink the set to what the current mask leaves visible, and the
   * next recompute would then lift the very restrictions it just applied.
   */
  const known = new WeakMap<Agent, Set<string>>()
  let active = true

  const sync = (agent: Agent): void => {
    if (!active) return
    const scoped = agent.ctx?.tools as unknown as ToolView | undefined
    if (typeof scoped?.restrict !== 'function' || typeof scoped?.getAll !== 'function') {
      debug(`skip: scoped view unusable restrict=${typeof scoped?.restrict} getAll=${typeof scoped?.getAll}`)
      return
    }

    let names = known.get(agent)
    if (names === undefined) {
      names = new Set<string>()
      known.set(agent, names)
    }
    // Each source is read on its own: the unscoped listing throws while a name
    // still has several definitions, and that must not blind the Agent view.
    const read = (view: ToolView, scope?: unknown): void => {
      try {
        for (const tool of view.getAll(scope)) names.add(tool.name)
      } catch (error) {
        debug(`listing unavailable: ${String(error)}`)
      }
    }
    read(scoped, agent)
    read(root)

    const denied: string[] = []
    for (const name of [...names].sort()) {
      // `run_code` is the reserved PTC program entry; naming it in a filter
      // makes `restrict()` throw and would silently disable admission entirely.
      if (name === 'run_code') continue
      if (!isResident(name, agent)) denied.push(name)
    }
    debug(`names=${names.size} denied=${denied.length} first=${denied.slice(0, 4).join(',')}`)

    const key = denied.join('\n')
    const current = mounted.get(agent)
    if (current !== undefined && current.key === key) return
    current?.lift()
    mounted.delete(agent)
    if (denied.length === 0) return

    try {
      const lift = scoped.restrict({ deny: denied })
      mounted.set(agent, { key, lift })
      debug(`mounted ${denied.length} denied`)
    } catch (error) {
      debug(`restrict FAILED: ${String(error)}`)
      ctx.logger.warn(`capability-policy: tool restriction failed; retaining host selection: ${String(error)}`)
    }
  }

  ctx.on('agent/pre-step', async ({ agent }, next) => {
    sync(agent)
    return next()
  })

  ctx.on('agent/disposed', ({ agent }: { agent: Agent }) => {
    mounted.delete(agent)
    known.delete(agent)
  })

  ctx.effect(() => () => {
    active = false
  }, 'capability-menu-policy: restore tool admission')

  return true
}
