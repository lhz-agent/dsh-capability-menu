import { describe, expect, it, vi } from 'vitest'
import { listVisibleTools } from '../src/tool-list.ts'

const tool = { name: 'example', description: 'A scoped tool', parameters: { type: 'object' } } as const

describe('listVisibleTools', () => {
  it('uses getAll on alpha hosts, preserving the scope and receiver', () => {
    const getAll = vi.fn(() => [tool])
    const schemas = vi.fn(() => [])
    const tools = { getAll, schemas }
    const scope = { preset: 'example' }

    expect(listVisibleTools(tools, scope)).toEqual([tool])
    expect(getAll).toHaveBeenCalledWith(scope)
    expect(getAll.mock.contexts[0]).toBe(tools)
    expect(schemas).not.toHaveBeenCalled()
  })

  it('lists global tools when getAll is the only API', () => {
    expect(listVisibleTools({ getAll: () => [tool] })).toEqual([tool])
  })

  it('uses scoped schemas on older hosts', () => {
    const schemas = vi.fn(() => [tool])
    const tools = { schemas }
    const scope = { preset: 'example' }

    expect(listVisibleTools(tools, scope)).toEqual([tool])
    expect(schemas).toHaveBeenCalledWith(scope)
    expect(schemas.mock.contexts[0]).toBe(tools)
  })
})
