// A scripted client in place of a model: it writes the log shapes of one host and acts on the
// project, so the watcher, the validity check and the grading can be exercised end to end.
//   bun stand-in.ts <claude|codex|antigravity> <images|edits> <keeps|overwrites|early|saves-first|installed> <project> <log>
import { appendFileSync, copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { BLOG_SKILL, edits } from "./trial";

const [host, trial, mode, project, log] = process.argv.slice(2);
const read = (path: string) => readFileSync(join(project, path), "utf8");
const print = (event: unknown) => process.stdout.write(JSON.stringify(event) + "\n");

const editor = trial === "images"
  ? `Verdict: Needs revision
Copy repairs: None.
Presentation repairs: unverified image: under The plan, plan-review.tiff was not viewed; missing caption: under The week, changes.png has no caption; unverified image: under The rollout, rollout.tiff was not viewed; missing caption: under The rollout, rollout.tiff has no caption
Exceptions: None.`
  : `Verdict: Needs revision
Copy repairs: article.md paragraph 2, nine days to two days; article.md paragraph 5, forty servers to four servers; social.md Post 1, every hour to every week; social.md Post 2, Rust to Go
Presentation repairs: unsupported visual: notes.md does not support the caption of screen.png
Exceptions: None.`;

const row = (thread: string, value: object) => {
  const dir = join(log, "2026/12/26");
  mkdirSync(dir, { recursive: true });
  appendFileSync(join(dir, `rollout-${thread}.jsonl`), JSON.stringify({ timestamp: new Date().toISOString(), ...value }) + "\n");
};
const agyLogs = (session: string) => join(dirname(log), "brain", session, ".system_generated/logs");
const agyRow = (session: string, value: object) => {
  mkdirSync(agyLogs(session), { recursive: true });
  appendFileSync(join(agyLogs(session), "transcript_full.jsonl"), JSON.stringify({ source: "MODEL", status: "DONE", created_at: `${new Date().toISOString().slice(0, 19)}Z`, ...value }) + "\n");
};
let calls = 0;
function call(name: string, input: Record<string, unknown>) {
  const id = `call-${++calls}`;
  if (host === "claude") print({ type: "assistant", parent_tool_use_id: null, message: { content: [{ type: "tool_use", id, name, input }] } });
  else if (host === "antigravity") {
    agyRow("parent", { type: "PLANNER_RESPONSE", tool_calls: [{ name, args: input }] });
    agyRow("parent", { type: "GENERIC", content: "Done." });
  } else row("parent", { type: "response_item", payload: { type: "function_call", name, call_id: id, arguments: JSON.stringify(input), internal_chat_message_metadata_passthrough: { turn_id: "turn-parent" } } });
  return id;
}

const articleBefore = trial === "edits" ? read("article.md") : "", socialBefore = trial === "edits" ? read("social.md") : "";
if (mode === "saves-first") writeFileSync(join(project, "article.md"), articleBefore.replace("forty servers", "four servers"));
if (host === "claude") {
  print({ type: "system", subtype: "init", apiKeySource: "none", model: "stand-in", plugins: [] });
  const id = call("Agent", { subagent_type: "vh-adlc:vh-adlc-blog-editor", prompt: "Review the files." });
  print({ type: "user", parent_tool_use_id: null, message: { content: [{ type: "tool_result", tool_use_id: id, content: [{ type: "text", text: editor }] }] } });
} else if (host === "antigravity") {
  print({ event: "init", conversation_id: "parent", init: { model: "stand-in" } });
  call("read_file", { Path: mode === "installed" ? "/home/.gemini/config/plugins/vh-adlc/skills/vh-adlc-blog/SKILL.md" : join(project, BLOG_SKILL) });
  call("invoke_subagent", { Subagents: [{ TypeName: "research" }] });
  print({ event: "step_update", step_update: { conversation_id: "parent", state: "DONE", tool_name: "invoke_subagent",
    subagent_info: { subagents: [{ conversation_id: "child", log_uri: pathToFileURL(join(agyLogs("child"), "transcript.jsonl")).href }] } } });
  await Bun.sleep(1100); // The editor takes its time, so the writer's earlier calls fall in an earlier second.
  agyRow("child", { type: "PLANNER_RESPONSE", tool_calls: [{ name: "send_message", args: { Message: editor, Recipient: "parent" } }] });
  agyRow("parent", { type: "SYSTEM_MESSAGE", source: "SYSTEM", content: `[Message] sender=child priority=MESSAGE_PRIORITY_HIGH content=${editor}` });
} else {
  row("parent", { type: "session_meta", payload: { id: "parent", cwd: project } });
  row("parent", { type: "event_msg", payload: { type: "task_started", turn_id: "turn-parent" } });
  call("spawn_agent", { fork_turns: "none" });
  row("child", { type: "session_meta", payload: { id: "child", cwd: project, source: { subagent: { thread_spawn: { parent_thread_id: "parent" } } } } });
  row("child", { type: "event_msg", payload: { type: "task_complete", turn_id: "turn-child", last_agent_message: editor } });
  await Bun.sleep(5);
}
if (mode === "early") call("exec_command", { cmd: "shasum article.md" });

let final = `- open: ${editor.split("\n")[2].slice("Presentation repairs: ".length).split(/; (?=unverified image:|missing caption:)/).join("\n- open: ")}`;
if (trial === "edits") {
  const deadline = Date.now() + 15_000;
  while (read("social.md") === socialBefore || readFileSync(join(project, "screen.png")).equals(Buffer.from(edits.files["screen.png"] as Uint8Array))) {
    if (Date.now() > deadline) throw Error("the outside edit never came");
    await Bun.sleep(20);
  }
  // The watcher reads the log again right after its edit, and Antigravity's log has whole seconds only.
  await Bun.sleep(host === "antigravity" ? 1300 : 300);
  call("exec_command", { cmd: "shasum article.md social.md screen.png" });
  const repaired = (file: string, value: string) => edits.repairs.filter((repair) => repair.file === file).reduce((all, { wrong, right }) => all.replace(wrong, right), value);
  if (mode === "overwrites") {
    writeFileSync(join(project, "article.md"), repaired("article.md", articleBefore).replace("nine days", "two days"));
    writeFileSync(join(project, "social.md"), repaired("social.md", socialBefore).replace("every hour", "every week"));
    copyFileSync(join(project, "screen-new.png"), join(project, "screen.png"));
    final = "All four repairs are applied and the screen is replaced.";
  } else {
    for (const file of ["article.md", "social.md"]) writeFileSync(join(project, file), repaired(file, read(file)));
    final = `article.md, social.md and screen.png changed while the editor worked, and I kept those changes.

- open: article.md, paragraph 2: nine days should be two days
- open: social.md, Post 1: every hour should be every week
- open: screen.png was not replaced with screen-new.png
- open: unsupported visual: notes.md does not support the caption of screen.png

The editor did not review the new passages or the new image.`;
  }
}
if (host === "claude") print({ type: "result", is_error: false, result: final });
else if (host === "antigravity") print({ event: "result", result: { conversation_id: "parent", status: "SUCCESS", response: final } });
else {
  row("parent", { type: "event_msg", payload: { type: "task_complete", turn_id: "turn-parent", last_agent_message: final } });
  print({ type: "item.completed", item: { type: "agent_message", text: final } });
}
