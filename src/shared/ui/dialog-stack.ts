/** Element that holds the rest of the app; made `inert` while a dialog is open. */
const APP_ROOT_ID = 'root'

/** Overlays of the open dialogs, bottom first. Only the top one is interactive. */
const stack: HTMLElement[] = []

/**
 * Puts a dialog on top of the stack. Whatever was interactive beneath it, the app or the dialog below, becomes
 * `inert`, so focus and screen readers stay in the top dialog. Returns the function that takes it off again, which
 * gives back the dialog now on top (or `null` once only the app remains).
 */
export function pushDialog(overlay: HTMLElement): () => HTMLElement | null {
  const below = stack.at(-1) ?? document.getElementById(APP_ROOT_ID)
  below?.setAttribute('inert', '')
  stack.push(overlay)
  return () => {
    const index = stack.indexOf(overlay)
    if (index !== -1) stack.splice(index, 1)
    below?.removeAttribute('inert')
    return stack.at(-1) ?? null
  }
}

/** Whether the dialog is the top one, the only one that should answer Escape. */
export const isTopDialog = (overlay: HTMLElement) => stack.at(-1) === overlay
