// With-Obsidian | scripts/maintenance/update.mjs
import { execFileSync } from "node:child_process";
const [task, ...options] = process.argv.slice(2);
if (options.length > 1 || options.some((arg) => arg !== "--dry-run"))
  throw Error("Only --dry-run is supported");
const commands = {
  "update-dependencies": [
    ["update", "-r", "--include-workspace-root", "--latest"],
  ],
  "update-self": [["self-update"]],
  ud: [["update"], ["dedupe"]],
};
commands["update-all"] = commands["update-dependencies"];
commands.iud = [["install", "--no-frozen-lockfile"], ...commands.ud];
for (const args of commands[task]) {
  console.log("pnpm " + args.join(" "));
  if (!options.length) execFileSync("pnpm", args, { stdio: "inherit" });
}
