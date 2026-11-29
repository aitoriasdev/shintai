import { afterEach, beforeEach, expect, it } from 'vitest'
import { isTopDialog, pushDialog } from './dialog-stack'

let appRoot: HTMLElement
const overlay = () => document.body.appendChild(document.createElement('div'))

beforeEach(() => {
  appRoot = document.body.appendChild(document.createElement('div'))
  appRoot.id = 'root'
})

afterEach(() => appRoot.remove())

it('keeps only the top dialog interactive, and hands back the one beneath when it closes', () => {
  const details = overlay()
  const closeDetails = pushDialog(details)
  expect(appRoot.inert).toBe(true)
  expect(isTopDialog(details)).toBe(true)

  const confirm = overlay()
  const closeConfirm = pushDialog(confirm)
  expect(details.inert).toBe(true)
  expect(isTopDialog(details)).toBe(false)
  expect(isTopDialog(confirm)).toBe(true)

  expect(closeConfirm()).toBe(details)
  expect(details.inert).toBe(false)
  expect(appRoot.inert).toBe(true)

  expect(closeDetails()).toBeNull()
  expect(appRoot.inert).toBe(false)
})
