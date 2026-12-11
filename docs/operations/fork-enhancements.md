# Maintaining fork enhancements

Runtime integration is limited to two upstream files:

- `apps/web/src/main.tsx` starts the independent page enhancements and disposes them on HMR.
- `apps/server/src/server.ts` decorates the PTY layer at application composition.

Sidebar, action controls, details panels, Settings, terminal manager, shared keybinding
schemas/defaults, and their tests match the local `upstream/main` baseline. Personal
tests live under the corresponding `fork` directory. Generated translation catalogs,
README, user guidance, and local installer tooling remain separate maintenance inputs.

## Client behavior

The default project-filter shortcut is `mod+alt+p`. A bottom-right gear opens the
extension's own preferences. This binding is client-local; it is not registered in
upstream Settings, sent to the server, or synchronized across origins or devices.
Previous custom bindings must be re-entered here. Storage-disabled browsers can use
an in-memory preference until reload.

The enhancer locates the existing sidebar combobox and clicks its native controls.
A collapsed sidebar is opened first; a scoped observer waits for its DOM state before
opening the mobile combobox. Shortcut opens center the popup on the last pointer position,
temporarily override the trigger's measured rectangle, and restore it on close or disposal.
Missing or ambiguous targets are skipped.

Action menus retain the upstream layout and native run/import/edit flows. Injected CSS
limits the height of portaled script menus by their existing edit-button structure.
The previous expanded action list, custom density adjustment and focus override are
removed so their host files can remain upstream-identical.

This is a build-shipped page enhancer, not an external CDP loader or a third-party
script sandbox. DOM and CSS adapters can require maintenance after upstream changes.
Do not copy entire host components into the fork or patch their private React state.

## Server and installer

`withForkTerminalEnvironment` wraps the existing PTY layer. It captures the owning
server's configuration and applies CLI context at spawn without changing terminal
manager code. The default T3 home remains implicit for development-state resolution.
Remote clients still use the owning server. Reopen existing terminals to refresh env.

The Nightly installer lives in `scripts/fork`. The old script path forwards arguments
with `exec` so existing project actions work. Validate relocation without installation:

```sh
sh -n scripts/fork/build-install-nightly-mac-arm64.sh
T3CODE_NIGHTLY_DRY_RUN=1 ./scripts/build-install-nightly-mac-arm64.sh
T3CODE_NIGHTLY_DRY_RUN=1 ./scripts/fork/build-install-nightly-mac-arm64.sh
```

## Upgrade verification

Run `vp run check:changed` and build the web client. In a real isolated client, exercise
shortcut changes, reload persistence, open/close, collapsed sidebar, narrow viewport,
ordinary button positioning, and long action menus. Verify terminal adapter tests before
claiming action replies still target the owning server. Do not test against live data.

Check source integration with `git diff upstream/main --name-only -- apps packages`:
excluding fork modules, tests, and translation catalogs, only the two entry files should
appear. Compare to the actual upstream revision used for the sync, not an old hash.
