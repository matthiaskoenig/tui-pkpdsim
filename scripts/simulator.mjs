/**
 * The TUIO simulator, which is a tracker a table is developed against.
 *
 * It is no longer a package of this repository: it is `@tui-core/simulator`, and this finds the
 * script of its command and runs it with the `node` which is running, rather than spawning the
 * command by its plain name. A shim of `node_modules/.bin` is no program under its plain name on
 * Windows, see issue #21, and `scripts/bin.mjs` is where that rule lives.
 *
 * Every option is handed on untouched, so `node scripts/simulator.mjs --port 3335` is the
 * simulator's own `--port`.
 */

import {spawn} from "node:child_process";

import {binScript} from "./bin.mjs";

const child = spawn(
  process.execPath, [binScript("@tui-core/simulator", "tui-simulator"), ...process.argv.slice(2)],
  {stdio: "inherit"});
child.on("exit", (code, signal) => {
  if (signal !== null) process.kill(process.pid, signal);
  else process.exitCode = code ?? 0;
});
