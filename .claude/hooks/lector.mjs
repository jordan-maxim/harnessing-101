/* global process */
// Logs every tool use (Pre and Post) into one file shared by all worktrees:
//   tail -f "$(git rev-parse --git-common-dir)/lector.log"
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';

try {
  const hook = JSON.parse(readFileSync(0, 'utf8'));
  const cwd = hook.cwd ?? process.cwd();
  const commonDir = resolve(cwd, execFileSync('git', ['rev-parse', '--git-common-dir'], { cwd }).toString().trim());
  const input = JSON.stringify(hook.tool_input ?? {}).replace(/\s+/g, ' ').slice(0, 120);
  const time = new Date().toISOString().slice(11, 19);
  appendFileSync(`${commonDir}/lector.log`, `${time} ${basename(cwd)} ${hook.hook_event_name} ${hook.tool_name} ${input}\n`);
} catch {
  // Never block a tool because logging failed.
}
