import type { PtyAdapter } from "@t3tools/shared/PtyAdapter";

/** Decorates PTY spawning; the default home stays implicit for dev CLI resolution. */
export function withThreadActionEnvironment(
  adapter: PtyAdapter["Service"],
  context: {
    readonly baseDir: string | undefined;
    readonly devUrl: URL | undefined;
    readonly defaultBaseDir: string;
  },
): PtyAdapter["Service"] {
  return {
    spawn: (input) =>
      adapter.spawn({
        ...input,
        env: {
          ...input.env,
          ...(context.baseDir === undefined || context.baseDir === context.defaultBaseDir
            ? {}
            : { T3CODE_HOME: context.baseDir }),
          ...(context.devUrl === undefined
            ? {}
            : { VITE_DEV_SERVER_URL: context.devUrl.toString() }),
        },
      }),
  };
}
