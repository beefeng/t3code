import { EnvironmentId, ProjectId } from "@t3tools/contracts/baseSchemas";
import { DEFAULT_CLIENT_SETTINGS } from "@t3tools/contracts/settings";
import { isMacPlatform } from "@t3tools/shared/keybindings";
import { describe, expect, it, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";

import { act, render } from "../../test/render";
import "~/index.css";
import Sidebar from "../components/Sidebar";
import { Sidebar as SidebarShell, SidebarProvider, SidebarTrigger } from "../components/ui/sidebar";
import { useHandleNewThread } from "../hooks/useHandleNewThread";
import { __setClientSettingsForTests, getClientSettings } from "../hooks/useSettings";
import { useProjects } from "../state/entities";
import type { Project } from "../types";
import { startForkEnhancements } from "./startEnhancements";

vi.mock("../state/entities", { spy: true });
vi.mock("../hooks/useHandleNewThread", { spy: true });
vi.mock("../components/sidebar/SidebarChrome", () => ({
  SidebarChromeHeader: () => null,
  SidebarChromeFooter: () => null,
}));

function project(id: string): Project {
  return {
    id: ProjectId.make(id),
    environmentId: EnvironmentId.make("local"),
    title: id,
    workspaceRoot: `/projects/${id}`,
    repositoryIdentity: null,
    defaultModelSelection: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    scripts: [],
  };
}
describe("sidebar project filter", () => {
  function mockSidebarDependencies(): void {
    vi.mocked(useHandleNewThread).mockReturnValue({
      activeDraftThread: null,
      activeThread: null,
      defaultProjectRef: null,
      defaultProjectFallbackReady: true,
      handleNewThread: vi.fn().mockResolvedValue(null),
      routeDraftId: null,
      routeThreadRef: null,
    });
  }

  it.each([true, false])(
    "startup enhancement opens the filter at the pointer (sidebar open: %s)",
    async (defaultOpen) => {
      using stack = new DisposableStack();
      localStorage.removeItem("t3-fork-project-filter-binding");
      stack.defer(startForkEnhancements());
      const previousSettings = getClientSettings();
      stack.defer(() => __setClientSettingsForTests(previousSettings));
      __setClientSettingsForTests({ ...DEFAULT_CLIENT_SETTINGS });
      await page.viewport(1200, 900);
      vi.mocked(useProjects).mockReturnValue([project("alpha"), project("beta")]);
      mockSidebarDependencies();
      await using _screen = await render(
        <SidebarProvider defaultOpen={defaultOpen}>
          <SidebarTrigger />
          <SidebarShell>
            <Sidebar routeReveal={{ observedKey: null, pendingKey: null }} />
          </SidebarShell>
        </SidebarProvider>,
      );

      const modifier = isMacPlatform(navigator.platform) ? "Meta" : "Control";
      window.dispatchEvent(new PointerEvent("pointermove", { clientX: 600, clientY: 450 }));
      await userEvent.keyboard(`{${modifier}>}{Alt>}p{/Alt}{/${modifier}}`);

      await expect.element(page.getByPlaceholder("Search projects...")).toHaveFocus();
      const popup = document.querySelector('[data-slot="combobox-popup"]');
      expect(popup).not.toBeNull();
      const surface = popup!.parentElement!;
      await vi.waitFor(() => {
        const surfaceRect = surface.getBoundingClientRect();
        expect(Math.abs(surfaceRect.left + surfaceRect.width / 2 - 600)).toBeLessThan(2);
        expect(Math.abs(surfaceRect.top + surfaceRect.height / 2 - 450)).toBeLessThan(2);
        // The surface clips its contents, so the popup must stay inside the visible box.
        const popupRect = popup!.getBoundingClientRect();
        expect(popupRect.left).toBeGreaterThanOrEqual(surfaceRect.left - 1);
        expect(popupRect.top).toBeGreaterThanOrEqual(surfaceRect.top - 1);
        expect(popupRect.right).toBeLessThanOrEqual(surfaceRect.right + 1);
        expect(popupRect.bottom).toBeLessThanOrEqual(surfaceRect.bottom + 1);
      });

      await userEvent.keyboard(`{${modifier}>}{Alt>}p{/Alt}{/${modifier}}`);
      await expect.element(page.getByPlaceholder("Search projects...")).not.toBeInTheDocument();
      const trigger = page.getByRole("combobox", { name: "Projects" });
      await userEvent.click(trigger);
      await expect.element(page.getByPlaceholder("Search projects...")).toHaveFocus();
      const triggerRect = document
        .querySelector('[data-sidebar="sidebar"] [data-slot="combobox-trigger"]')!
        .getBoundingClientRect();
      await vi.waitFor(() => {
        const rect = document
          .querySelector('[data-slot="combobox-popup"]')!
          .getBoundingClientRect();
        expect(Math.abs(rect.left - Math.max(5, triggerRect.left))).toBeLessThan(2);
      });
      await userEvent.keyboard("{Escape}");
      await expect.element(page.getByPlaceholder("Search projects...")).not.toBeInTheDocument();
      const stop = startForkEnhancements();
      stop();
      await userEvent.keyboard(`{${modifier}>}{Alt>}p{/Alt}{/${modifier}}`);
      expect(document.querySelector('[data-slot="combobox-popup"]')).toBeNull();
      stack.defer(startForkEnhancements());
      stack.defer(startForkEnhancements());
      window.dispatchEvent(new PointerEvent("pointermove", { clientX: 600, clientY: 450 }));
      await userEvent.keyboard(`{${modifier}>}{Alt>}p{/Alt}{/${modifier}}`);
      await expect.element(page.getByPlaceholder("Search projects...")).toHaveFocus();
      await userEvent.keyboard("{Escape}");
      await page.viewport(390, 844);
      await vi.waitFor(() => {
        expect(
          document
            .querySelector('[data-slot="sidebar-wrapper"]')
            ?.getAttribute("data-sidebar-state"),
        ).toBe("collapsed");
      });
      window.dispatchEvent(new PointerEvent("pointermove", { clientX: 2000, clientY: 2000 }));
      await userEvent.keyboard(`{${modifier}>}{Alt>}p{/Alt}{/${modifier}}`);
      await expect.element(page.getByPlaceholder("Search projects...")).toHaveFocus();
      await vi.waitFor(() => {
        const rect = document
          .querySelector('[data-slot="combobox-popup"]')!
          .parentElement!.getBoundingClientRect();
        expect(rect.left).toBeGreaterThanOrEqual(0);
        expect(rect.right).toBeLessThanOrEqual(390);
        expect(rect.bottom).toBeLessThanOrEqual(844);
      });
    },
  );

  it("does not reopen the filter when the shortcut is pressed without projects", async () => {
    using stack = new DisposableStack();
    stack.defer(startForkEnhancements());
    const previousSettings = getClientSettings();
    stack.defer(() => __setClientSettingsForTests(previousSettings));
    __setClientSettingsForTests({ ...DEFAULT_CLIENT_SETTINGS });
    await page.viewport(1200, 900);
    vi.mocked(useProjects).mockReturnValue([]);
    mockSidebarDependencies();
    const tree = () => (
      <SidebarProvider>
        <SidebarShell>
          <Sidebar routeReveal={{ observedKey: null, pendingKey: null }} />
        </SidebarShell>
      </SidebarProvider>
    );
    await using screen = await render(tree());

    const modifier = isMacPlatform(navigator.platform) ? "Meta" : "Control";
    await userEvent.keyboard(`{${modifier}>}{Alt>}p{/Alt}{/${modifier}}`);

    vi.mocked(useProjects).mockReturnValue([project("alpha")]);
    await screen.rerender(tree());

    await expect.element(page.getByRole("combobox", { name: "Projects" })).toBeInTheDocument();
    expect(document.querySelector('[data-slot="combobox-popup"]')).toBeNull();
  });
});

it("keeps shortcut preferences independent of the host settings and cleans up on reload", async () => {
  using resources = new DisposableStack();
  const key = "t3-fork-project-filter-binding";
  const saved = localStorage.getItem(key);
  resources.defer(() =>
    saved === null ? localStorage.removeItem(key) : localStorage.setItem(key, saved),
  );
  localStorage.removeItem(key);
  const stop = startForkEnhancements();
  resources.defer(stop);
  await userEvent.click(page.getByRole("button", { name: "Personal enhancements" }));
  const input = page.getByLabelText("Project filter shortcut");
  await userEvent.fill(input, "mod+alt+y");
  await userEvent.click(page.getByRole("button", { name: "Save", exact: true }));
  expect(localStorage.getItem(key)).toBe("mod+alt+y");
  await act(() => stop());
  expect(document.querySelector("[data-fork-launcher]")).toBeNull();
  resources.defer(startForkEnhancements());
  await userEvent.click(page.getByRole("button", { name: "Personal enhancements" }));
  await expect.element(input).toHaveValue("mod+alt+y");
});
