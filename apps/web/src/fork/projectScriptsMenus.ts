/** Adapts newly mounted portal menus, without observing application content or streams. */
export function startProjectScriptsMenus(): () => void {
  const markMenus = () => {
    for (const popup of document.querySelectorAll<HTMLElement>('[data-slot="menu-popup"]')) {
      const importsProjectFile = Array.from(
        popup.querySelectorAll('[data-slot="menu-group-label"]'),
      ).some((label) => label.textContent?.includes("t3.json"));
      if (
        !importsProjectFile &&
        !popup.querySelector('[data-slot="menu-item"] button svg.lucide-settings')
      )
        continue;
      popup.dataset.forkProjectActions = popup.querySelector('[data-density="touch"]')
        ? "menu"
        : "toolbar";
    }
  };
  const observer = new MutationObserver(markMenus);
  observer.observe(document.body, { childList: true });
  markMenus();
  return () => {
    observer.disconnect();
    for (const popup of document.querySelectorAll<HTMLElement>("[data-fork-project-actions]")) {
      delete popup.dataset.forkProjectActions;
    }
  };
}
