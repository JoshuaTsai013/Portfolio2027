import mdx from "@mdx-js/rollup";
import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vite";

export default defineConfig({
  // MDX must compile before React Router's plugin sees the modules.
  plugins: [{ enforce: "pre", ...mdx() }, reactRouter()],
  resolve: {
    tsconfigPaths: true,
  },
});
