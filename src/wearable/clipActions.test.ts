import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { actions, getState, setState } from '../state/store'
import { openAlert } from '../state/selectors'
import { clipAction, clipLight } from './clipActions'
import { onClipPress } from './clipBus'
import { connectWearable, SimulatedWristband } from './simulator'

const idle = { sosAt: null, alert: false, fallCheck: false, canTalk: true }

describe('APNE clip', () => {
  const initial = getState()
  let cleanup: (() => void)[] = []
  beforeEach(() => { vi.useFakeTimers(); vi.stubGlobal('window', globalThis) })
  afterEach(() => {
    cleanup.forEach(stop => stop())
    cleanup = []
    setState(() => initial)
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })
  it('routes clip Help through countdown, alert, family acknowledgement and resolution', () => {
    const device = new SimulatedWristband()
    cleanup.push(connectWearable(device))
    let countdown = false
    cleanup.push(onClipPress(b => { countdown = clipAction(b, idle) === 'countdown' }))
    device.pressButton('help')
    expect(countdown).toBe(true)
    // Same store action called when the parent SOS countdown expires.
    actions.raiseAlert('sos')
    const alert = () => openAlert(getState().alerts)
    expect(clipLight(alert(), false)).toBe('help')
    actions.acknowledgeAlert(alert()!.id, 'Priya')
    expect(clipLight(alert(), false)).toBe('coming')
    actions.resolveAlert(alert()!.id)
    expect(clipLight(alert(), false)).toBe('idle')
  })
  it('stops offline presses and preserves the cancellation window and fall response', () => {
    const device = new SimulatedWristband()
    const listen = vi.fn()
    cleanup.push(connectWearable(device), onClipPress(listen))
    device.setConnected(false)
    device.pressButton('help')
    expect(listen).not.toHaveBeenCalled()
    device.setConnected(true)
    device.pressButton('talk')
    expect(listen).toHaveBeenCalledWith('talk')
    expect(clipAction('yes', { ...idle, sosAt: 1000 }, 5999)).toBe('cancel')
    expect(clipAction('yes', { ...idle, sosAt: 1000 }, 6000)).toBeUndefined()
    expect(clipAction('yes', { ...idle, fallCheck: true })).toBe('okay')
    expect(clipAction('talk', { ...idle, canTalk: false })).toBeUndefined()
  })
})
