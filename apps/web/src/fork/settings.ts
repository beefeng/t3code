import {
  isMacPlatform,
  parseKeybindingShortcut,
  shortcutKeyFromEvent,
} from "@t3tools/shared/keybindings";
import { getMessages, mSource, msg, onLocaleChange } from "gt-react";

const DEFAULT_PROJECT_FILTER_SHORTCUT = "mod+alt+p";
const STORAGE_KEY = "t3-fork-project-filter-binding";

/** Client-local preferences; no upstream settings schema or server file is modified. */
export function startEnhancementSettings() {
  let binding = DEFAULT_PROJECT_FILTER_SHORTCUT;
  let resolve = mSource;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && parseKeybindingShortcut(stored)) binding = stored;
  } catch {
    // A browser with storage disabled can still use and edit the in-memory binding.
  }
  const launcher = document.createElement("button");
  launcher.type = "button";
  launcher.className = "t3-fork-launcher";
  launcher.textContent = "⚙";
  launcher.title = resolve(msg("Personal enhancements"));
  launcher.setAttribute("aria-label", launcher.title);
  launcher.dataset.forkLauncher = "";
  const dialog = document.createElement("dialog");
  dialog.className = "t3-fork-settings";
  dialog.dataset.forkSettings = "";
  const title = document.createElement("h2");
  title.textContent = launcher.title;
  title.id = "t3-fork-settings-title";
  dialog.setAttribute("aria-labelledby", title.id);
  const form = document.createElement("form");
  const label = document.createElement("label");
  label.textContent = resolve(msg("Project filter shortcut"));
  const input = document.createElement("input");
  input.id = "t3-fork-project-filter-key";
  input.dataset.keybindingCapture = "";
  input.value = binding;
  input.autocomplete = "off";
  label.htmlFor = input.id;
  input.addEventListener("keydown", (event) => {
    if (!(event.metaKey || event.ctrlKey || event.altKey)) return;
    event.preventDefault();
    event.stopPropagation();
    if (["Meta", "Control", "Alt", "Shift"].includes(event.key)) return;
    const mac = isMacPlatform(navigator.platform);
    input.value = [
      event.metaKey && (mac ? "mod" : "meta"),
      event.ctrlKey && (mac ? "ctrl" : "mod"),
      event.altKey && "alt",
      event.shiftKey && "shift",
      shortcutKeyFromEvent(event),
    ]
      .filter(Boolean)
      .join("+");
  });
  const status = document.createElement("p");
  status.setAttribute("role", "status");
  const actions = document.createElement("div");
  const close = document.createElement("button");
  close.type = "button";
  close.textContent = resolve(msg("Cancel"));
  close.addEventListener("click", () => dialog.close());
  const save = document.createElement("button");
  save.type = "submit";
  save.textContent = resolve(msg({ context: "verb" })`Save`);
  actions.append(close, save);
  form.append(label, input, status, actions);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const next = input.value.trim();
    if (!parseKeybindingShortcut(next)) {
      status.textContent = resolve(msg("Invalid shortcut"));
      input.focus();
      return;
    }
    binding = next;
    try {
      localStorage.setItem(STORAGE_KEY, binding);
    } catch {
      status.textContent = resolve(msg("This shortcut will only be kept until the page reloads."));
      return;
    }
    dialog.close();
  });
  const updateCopy = async () => {
    resolve = await getMessages();
    launcher.title = resolve(msg("Personal enhancements"));
    launcher.setAttribute("aria-label", launcher.title);
    title.textContent = launcher.title;
    label.textContent = resolve(msg("Project filter shortcut"));
    close.textContent = resolve(msg("Cancel"));
    save.textContent = resolve(msg({ context: "verb" })`Save`);
  };
  const stopMessages = onLocaleChange(() => void updateCopy());
  void updateCopy();
  dialog.append(title, form);
  launcher.addEventListener("click", () => {
    input.value = binding;
    status.textContent = "";
    dialog.showModal();
    input.focus();
  });
  document.body.append(launcher, dialog);
  return {
    shortcut: () => parseKeybindingShortcut(binding)!,
    dispose: () => {
      stopMessages();
      dialog.close();
      dialog.remove();
      launcher.remove();
    },
  };
}
