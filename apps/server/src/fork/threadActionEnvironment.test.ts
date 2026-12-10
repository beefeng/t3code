import * as NodeServices from "@effect/platform-node/NodeServices";
import { it } from "@effect/vitest";
import * as PtyAdapter from "@t3tools/shared/PtyAdapter";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { expect } from "vite-plus/test";

import * as ServerConfig from "../config.ts";
import { withThreadActionEnvironment } from "./threadActionEnvironment.ts";
import { withForkTerminalEnvironment } from "./terminalLayer.ts";

it.effect.each([undefined, "/home/user/.t3", "/worktree/.t3"])(
  "keeps a terminal on its owning server with home %s",
  (baseDir) =>
    Effect.gen(function* () {
      const inputs: PtyAdapter.PtySpawnInput[] = [];
      const adapter = PtyAdapter.PtyAdapter.of({
        spawn: (input) => {
          inputs.push(input);
          return Effect.fail(new PtyAdapter.PtySpawnError({ adapter: "test" }));
        },
      });
      const env = { T3CODE_THREAD_ID: "thread-a", PATH: "/bin" };
      const wrapped = withThreadActionEnvironment(adapter, {
        baseDir,
        devUrl: new URL("http://localhost:5733"),
        defaultBaseDir: "/home/user/.t3",
      });
      yield* Effect.exit(
        wrapped.spawn({ shell: "/bin/sh", cwd: "/project", cols: 80, rows: 24, env }),
      );
      expect(inputs[0]?.env).toEqual({
        ...env,
        VITE_DEV_SERVER_URL: "http://localhost:5733/",
        ...(baseDir === "/worktree/.t3" ? { T3CODE_HOME: baseDir } : {}),
      });
      expect(env).toEqual({ T3CODE_THREAD_ID: "thread-a", PATH: "/bin" });
    }),
);

it.effect("provides the decorated PTY at the server composition boundary", () => {
  const inputs: PtyAdapter.PtySpawnInput[] = [];
  const base = Layer.succeed(PtyAdapter.PtyAdapter, {
    spawn: (input: PtyAdapter.PtySpawnInput) => {
      inputs.push(input);
      return Effect.fail(new PtyAdapter.PtySpawnError({ adapter: "test" }));
    },
  });
  const config = ServerConfig.layerTest("/project", { prefix: "t3-fork-layer-" });
  return Effect.gen(function* () {
    const service = yield* PtyAdapter.PtyAdapter;
    const owningConfig = yield* ServerConfig.ServerConfig;
    yield* Effect.exit(
      service.spawn({
        shell: "/bin/sh",
        cwd: "/project",
        cols: 80,
        rows: 24,
        env: { T3CODE_THREAD_ID: "thread-b" },
      }),
    );
    expect(inputs[0]?.env.T3CODE_HOME).toBe(owningConfig.baseDir);
    expect(inputs[0]?.env.T3CODE_THREAD_ID).toBe("thread-b");
  }).pipe(
    Effect.provide(
      withForkTerminalEnvironment(base).pipe(
        Layer.provideMerge(config),
        Layer.provideMerge(NodeServices.layer),
      ),
    ),
    Effect.scoped,
  );
});
