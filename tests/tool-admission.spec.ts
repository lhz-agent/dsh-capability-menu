import { fileURLToPath } from 'node:url'
import { describe, expect, it, vi } from 'vitest'
import { installToolAdmission } from '../src/tool-admission.ts'

// Keep the module's diagnostics out of the default path: a run of this suite
// must not leave entries that look like a live session's admission record.
process.env.DSH_CAPABILITY_MENU_DEBUG_LOG = fileURLToPath(new URL('./.admission-test.log', import.meta.url))

type Handler = (payload: unknown, next: () => Promise<void>) => unknown

interface FakeView {
  restrict: ReturnType<typeof vi.fn>
  getAll: ReturnType<typeof vi.fn>
}

function view(names: readonly string[]): FakeView {
  return {
    getAll: vi.fn(() => names.map(name => ({ name }))),
    restrict: vi.fn(() => vi.fn()),
  }
}

function harness(rootTools: unknown) {
  const handlers = new Map<string, Handler[]>()
  const ctx = {
    tools: rootTools,
    logger: { warn: vi.fn() },
    on(event: string, handler: Handler) {
      const list = handlers.get(event) ?? []
      list.push(handler)
      handlers.set(event, list)
      return () => {}
    },
    // Mirrors Cordis: the callback registers a disposer and is not run now.
    effect(fn: () => () => void) {
      return fn()
    },
  }
  const emit = async (event: string, payload: unknown): Promise<void> => {
    for (const handler of handlers.get(event) ?? []) await handler(payload, async () => {})
  }
  return { ctx, emit }
}

function agentWith(names: readonly string[]) {
  const scoped = view(names)
  return { agent: { ctx: { tools: scoped } }, scoped }
}

describe('installToolAdmission', () => {
  it('declines the install when the root view cannot restrict', () => {
    const { ctx } = harness({ getAll: vi.fn(() => []) })
    expect(installToolAdmission(ctx as never, () => true)).toBe(false)
  })

  it('denies every non-resident name and never names the PTC entry', async () => {
    const resident = new Set(['read', 'write'])
    const { ctx, emit } = harness(view(['read', 'write', 'compress', 'run_code']))
    const { agent, scoped } = agentWith(['read', 'write', 'compress', 'run_code'])

    expect(installToolAdmission(ctx as never, name => resident.has(name))).toBe(true)
    await emit('agent/pre-step', { agent })

    expect(scoped.restrict).toHaveBeenCalledTimes(1)
    expect(scoped.restrict).toHaveBeenCalledWith({ deny: ['compress'] })
  })

  it('leaves the agent alone when every name is resident', async () => {
    const { ctx, emit } = harness(view(['read']))
    const { agent, scoped } = agentWith(['read'])

    installToolAdmission(ctx as never, () => true)
    await emit('agent/pre-step', { agent })

    expect(scoped.restrict).not.toHaveBeenCalled()
  })

  it('does not re-mount an unchanged mask', async () => {
    const { ctx, emit } = harness(view(['read', 'compress']))
    const { agent, scoped } = agentWith(['read', 'compress'])

    installToolAdmission(ctx as never, name => name === 'read')
    await emit('agent/pre-step', { agent })
    await emit('agent/pre-step', { agent })

    expect(scoped.restrict).toHaveBeenCalledTimes(1)
  })

  it('lifts the previous mask before mounting a narrower one', async () => {
    const { ctx, emit } = harness(view(['read', 'compress', 'web_search']))
    const { agent, scoped } = agentWith(['read', 'compress', 'web_search'])
    const lift = vi.fn()
    scoped.restrict.mockReturnValueOnce(lift)

    const resident = new Set(['read', 'compress'])
    installToolAdmission(ctx as never, name => resident.has(name))
    await emit('agent/pre-step', { agent })
    expect(scoped.restrict).toHaveBeenLastCalledWith({ deny: ['web_search'] })

    resident.delete('compress')
    await emit('agent/pre-step', { agent })

    expect(lift).toHaveBeenCalledTimes(1)
    expect(scoped.restrict).toHaveBeenLastCalledWith({ deny: ['compress', 'web_search'] })
  })

  it('keeps the step alive when restrict throws', async () => {
    const { ctx, emit } = harness(view(['read', 'compress']))
    const { agent, scoped } = agentWith(['read', 'compress'])
    scoped.restrict.mockImplementation(() => {
      throw new Error('reserved entry')
    })

    installToolAdmission(ctx as never, name => name === 'read')
    await expect(emit('agent/pre-step', { agent })).resolves.toBeUndefined()
    expect(ctx.logger.warn).toHaveBeenCalled()
  })

  it('forgets an agent once it is disposed', async () => {
    const { ctx, emit } = harness(view(['read', 'compress']))
    const { agent, scoped } = agentWith(['read', 'compress'])

    installToolAdmission(ctx as never, name => name === 'read')
    await emit('agent/pre-step', { agent })
    await emit('agent/disposed', { agent })
    await emit('agent/pre-step', { agent })

    expect(scoped.restrict).toHaveBeenCalledTimes(2)
  })
})
