import * as PtyAdapter from "@t3tools/shared/PtyAdapter";
import * as HostProcess from "@t3tools/shared/HostProcess";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Path from "effect/Path";

import { ServerConfig } from "../config.ts";
import { withThreadActionEnvironment } from "./threadActionEnvironment.ts";

/** Adds the owning server's CLI context at the application's PTY composition boundary. */
export function withForkTerminalEnvironment<E, R>(base: Layer.Layer<PtyAdapter.PtyAdapter, E, R>) {
  return Layer.effect(
    PtyAdapter.PtyAdapter,
    Effect.gen(function* () {
      const adapter = yield* PtyAdapter.PtyAdapter;
      const { baseDir, devUrl } = yield* ServerConfig;
      const path = yield* Path.Path;
      const home = yield* HostProcess.HomeDirectory;
      return withThreadActionEnvironment(adapter, {
        baseDir,
        devUrl,
        defaultBaseDir: path.join(home, ".t3"),
      });
    }),
  ).pipe(Layer.provide(base));
}
