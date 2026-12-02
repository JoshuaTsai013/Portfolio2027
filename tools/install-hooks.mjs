// Runs on `npm install` (the "prepare" script): points git at the tracked .githooks/ folder.
// Never fails the install: CI and deploy builds may run outside a git checkout.
import { execFileSync } from "node:child_process";

try {
  execFileSync("git", ["rev-parse", "--is-inside-work-tree"], { stdio: "ignore" });
  execFileSync("git", ["config", "core.hooksPath", ".githooks"], { stdio: "ignore" });
} catch {
  // Not a git checkout, or git is missing: nothing to install.
}
