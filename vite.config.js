import { defineConfig } from "vite";

export default defineConfig({
  envPrefix: ["VITE_", "NEXT_PUBLIC_"],
  build: {
    rollupOptions: {
      input: {
        home: "index.html",
        wholesale: "wholesale.html",
        account: "account.html",
        admin: "admin.html"
      }
    }
  }
});
