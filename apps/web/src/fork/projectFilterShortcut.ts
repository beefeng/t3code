import type { KeybindingShortcut } from "@t3tools/contracts";
import { matchesKeybindingShortcut } from "@t3tools/shared/keybindings";

let stopActive: (() => void) | undefined;

function findFilterTrigger() {
  const triggers = document.querySelectorAll<HTMLButtonElement>(
    '[data-sidebar="sidebar"] button[data-slot="combobox-trigger"]',
  );
  return triggers.length === 1 ? triggers[0] : undefined;
}

function anchorAtPointer(trigger: HTMLButtonElement, point: { x: number; y: number }) {
  const descriptor = Object.getOwnPropertyDescriptor(trigger, "getBoundingClientRect");
  const measure = () =>
    new DOMRect(
      Math.max(0, Math.min(point.x, window.innerWidth - 8)),
      Math.max(0, Math.min(point.y, window.innerHeight - 8)),
      0,
      0,
    );
  // Base UI measures its existing trigger; only shortcut opens borrow a pointer anchor.
  Object.defineProperty(trigger, "getBoundingClientRect", { configurable: true, value: measure });
  const observer = new MutationObserver(() => {
    if (trigger.getAttribute("aria-expanded") !== "true") restore();
  });
  const restore = () => {
    observer.disconnect();
    trigger.removeEventListener("pointerdown", restore);
    if (trigger.getBoundingClientRect === measure) {
      if (descriptor) Object.defineProperty(trigger, "getBoundingClientRect", descriptor);
      else Reflect.deleteProperty(trigger, "getBoundingClientRect");
    }
  };
  observer.observe(trigger, { attributes: true, attributeFilter: ["aria-expanded"] });
  trigger.addEventListener("pointerdown", restore, { once: true });
  return restore;
}

/** Installs a DOM-only shortcut against the upstream sidebar's existing combobox trigger. */
export function startProjectFilterShortcut(readShortcut: () => KeybindingShortcut): () => void {
  stopActive?.();
  let pointer: { readonly x: number; readonly y: number } | null = null;
  let restoreAnchor = () => {};
  let cancelPending = () => {};
  const rememberPointer = (event: PointerEvent) => {
    pointer = { x: event.clientX, y: event.clientY };
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.repeat || event.isComposing) return;
    if (
      event.target instanceof Element &&
      event.target.closest("[data-keybinding-capture], [data-terminal-owner]")
    )
      return;
    if (!matchesKeybindingShortcut(event, readShortcut(), navigator.platform)) return;
    const trigger = findFilterTrigger();
    if (!trigger || trigger.disabled) return;
    const dialog = document.querySelector('[role="dialog"], dialog[open]');
    if (dialog && !dialog.contains(trigger) && trigger.getAttribute("aria-expanded") !== "true")
      return;
    event.preventDefault();
    event.stopPropagation();
    cancelPending();
    restoreAnchor();
    if (trigger.getAttribute("aria-expanded") === "true") {
      trigger.click();
      return;
    }
    const openFilter = () => {
      cancelPending();
      const current = findFilterTrigger();
      if (!current || current.disabled) return;
      if (pointer !== null) restoreAnchor = anchorAtPointer(current, pointer);
      current.click();
    };
    const sidebarToggle = document.querySelector<HTMLButtonElement>(
      '[data-sidebar="trigger"][aria-pressed="false"]',
    );
    const wrapper = document.querySelector('[data-slot="sidebar-wrapper"]');
    if (sidebarToggle && wrapper) {
      // The mobile sheet must mount and release inertness before its combobox can open.
      const observer = new MutationObserver(() => {
        if (wrapper.getAttribute("data-sidebar-state") === "expanded") openFilter();
      });
      cancelPending = () => observer.disconnect();
      observer.observe(wrapper, { attributes: true, attributeFilter: ["data-sidebar-state"] });
      sidebarToggle.click();
    } else openFilter();
  };
  window.addEventListener("keydown", onKeyDown, true);
  window.addEventListener("pointermove", rememberPointer, { passive: true });
  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    window.removeEventListener("keydown", onKeyDown, true);
    cancelPending();
    restoreAnchor();
    window.removeEventListener("pointermove", rememberPointer);
    if (stopActive === stop) stopActive = undefined;
  };
  stopActive = stop;
  return stop;
}
