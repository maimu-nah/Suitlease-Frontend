import { URL, fileURLToPath } from "node:url";
import config from "../vite.config.js";
const mock = fileURLToPath(new URL("./simulation.tsx", import.meta.url));
// Only the standalone localhost preview loads simulated modules.
export default {
  ...config,
  envDir: false,
  envPrefix: "SUITELEASE_DEMO_ONLY_",
  server: { host: "127.0.0.1", port: 5188, strictPort: true, open: false },
  plugins: [
    {
      name: "suitlease-local-preview",
      enforce: "pre",
      configResolved({ command }) {
        if (command !== "serve") throw Error("Preview only");
      },
      resolveId(id) {
        if (
          /\/(api|context\/AuthProvider|Firebase\/firebase\.config)(\.[jt]sx?)?$/.test(
            id,
          ) &&
          id.startsWith(".")
        )
          return mock;
      },
    },
    ...config.plugins,
  ],
};
