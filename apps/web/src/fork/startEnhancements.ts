import projectScriptsCss from "./projectScripts.css?inline";
import { startProjectScriptsMenus } from "./projectScriptsMenus";
import { startProjectFilterShortcut } from "./projectFilterShortcut";
import { startEnhancementSettings } from "./settings";

let stopActive: (() => void) | undefined;

/** Loads independent UI enhancements; disposal restores the page without changing host state. */
export function startForkEnhancements(): () => void {
  stopActive?.();
  if (!document.head || !document.body) return () => {};
  const style = document.createElement("style");
  style.dataset.forkEnhancements = "";
  style.textContent = projectScriptsCss;
  document.head.append(style);
  const stopMenus = startProjectScriptsMenus();
  const settings = startEnhancementSettings();
  const stopShortcut = startProjectFilterShortcut(settings.shortcut);
  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    stopShortcut();
    stopMenus();
    settings.dispose();
    style.remove();
    if (stopActive === stop) stopActive = undefined;
  };
  stopActive = stop;
  return stop;
}
