"""Prepare isolated T3 Code workspaces for benchmark runs, follow them, and read back what ran.

This module only touches T3 through its `t3` command and a read-only view of its
database. Turning a finished run into a registered benchmark result is done by
`benchmark.py import`, which uses `inspect_run` and `outside_access` from here.
"""

from __future__ import annotations

from contextlib import closing
import datetime as dt
import glob
import hashlib
import json
import os
from pathlib import Path
import re
import secrets
import shutil
import sqlite3
import stat
import subprocess
from typing import Any


# The prompt every T3 run so far has used; changing it would break comparability.
PROMPT = "Read the README.md file and implement it"
WORKSPACE_NAME = "tetris"
UNLISTABLE = 0o300
ARCHIVE_NAME = "archive"
LOCK_STATE = "locked.json"
LOCK_EXTRA = "lock-extra"
# What stays readable while a run's sources are locked: what the tool itself needs.
LOCK_KEEP = {"scripts", ".bench", "benchmark-runs.json", "pricing.json", "ranking.json", "TETRIS.md"}
FINISHED_TURN_STATUSES = {"completed", "failed", "interrupted"}
HARNESSES = {
    "claudeAgent": {"harness": "t3_claude", "harness_label": "T3 Code / Claude Agent SDK", "provider_label": "Claude Agent SDK"},
    "opencode": {"harness": "t3_opencode", "harness_label": "T3 Code / OpenCode"},
    "codex": {"harness": "t3_codex", "harness_label": "T3 Code / Codex", "provider_label": "Codex"},
}
COPY_IGNORE = shutil.ignore_patterns("node_modules", "dist", ".git", ".DS_Store")
PATH_KEYS = {"path", "file_path", "filePath", "fileName", "filename", "notebook_path", "cwd", "directory"}
# Shell commands and tool scripts; only tokens that clearly name a user's files are checked,
# because commands also carry URLs, regexes, and code comments.
COMMAND_KEYS = {"command", "cmd", "code", "input"}
USER_ROOTS = ("/Users/", "/home/", "/Volumes/", "/root/")
# Places a coding agent legitimately touches outside its workspace.
SYSTEM_PREFIXES = (
    "/dev/", "/usr/", "/bin/", "/sbin/", "/etc/", "/tmp/", "/private/tmp/", "/var/folders/",
    "/private/var/folders/", "/opt/", "/System/", "/Library/", "/Applications/",
)
# Package caches, and the harness's own skill files (Codex reads ~/.codex/skills/playwright to drive a browser).
HOME_CACHES = (".npm", ".cache", ".nvm", ".bun", ".yarn", ".pnpm-store", ".node-gyp", "Library/Caches", ".codex/skills")
# Harnesses look for instruction files in every folder above the workspace.
INSTRUCTION_FILES = ("AGENTS.md", "CLAUDE.md")
# How a locked or protected path shows up in a listing the lock refused.
DENIED = re.compile(r"Permission denied|Operation not permitted")
# Web search queries and fetched URLs; looking up the rules is fine, looking up this benchmark is not.
WEB_KEYS = {"url", "query", "patterns"}
WEB_MODES = ("open", "blocked")
# Module specifiers in code an agent writes resolve relative to that file, not the shell's directory.
MODULE_SPECIFIER = re.compile(r"""(?:\bfrom\s+|\bimport\s*\(\s*|\brequire\s*\(\s*)(['"])\.\.?/[^'"\n]*\1""")
PATH_TOKEN = re.compile(r"""(?:^|(?<=[\s='"(]))((?:~|\.\.|/)[^\s'"|;&<>()`]*)""")


class RunError(RuntimeError):
    pass



def slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9.]+", "-", text.lower()).strip("-")


def pending_dir(root: Path) -> Path:
    return root / ".bench" / "pending"


def connect(t3_home: Path) -> sqlite3.Connection:
    database = t3_home / "userdata" / "statev2.sqlite"
    if not database.is_file():
        raise RunError(f"T3 database does not exist: {database}")
    connection = sqlite3.connect(database.resolve().as_uri() + "?mode=ro", uri=True)
    connection.row_factory = sqlite3.Row
    return connection


def t3_command(*args: str) -> str:
    binary = os.environ.get("T3_BIN") or shutil.which("t3")
    if not binary:
        raise RunError("The t3 command was not found; open T3 Code once to install it, or set T3_BIN")
    process = subprocess.run([binary, *args], text=True, capture_output=True)
    if process.returncode:
        raise RunError(f"t3 {' '.join(args)} failed:\n{process.stdout}{process.stderr}")
    return process.stdout


def spec_provenance(root: Path) -> dict[str, Any]:
    spec = root / "TETRIS.md"
    try:
        commit = subprocess.run(
            ["git", "rev-parse", "HEAD"], cwd=root, text=True, capture_output=True, check=True,
        ).stdout.strip()
        dirty = bool(subprocess.run(
            ["git", "status", "--porcelain", "--", "TETRIS.md"], cwd=root, text=True, capture_output=True, check=True,
        ).stdout.strip())
    except (OSError, subprocess.CalledProcessError):
        commit, dirty = None, None
    return {"sha256": hashlib.sha256(spec.read_bytes()).hexdigest(), "commit": commit, "modified": dirty}


def new_run(
    root: Path, model: str, effort: str, workspaces: Path, open_app: bool = True, register: bool = True,
) -> dict[str, Any]:
    """Create an isolated workspace holding only the task, and register it as a T3 project.

    With register=False the workspace is registered some other way, e.g. by an agent through
    T3's own tools; import finds the thread by the workspace path either way."""
    root = root.resolve()
    workspaces = workspaces.expanduser().resolve()
    if workspaces == root or root in workspaces.parents:
        raise RunError("Workspaces must live outside the benchmark repository, where other implementations are")
    # Only one run may be active: runs share /tmp and local ports, and OpenCode needs to read
    # every folder above its workspace, so the active run's folder must be the only one there.
    active = [record["key"] for record in load_pending(root) if Path(record["workspace"]).parent.parent == workspaces]
    if active:
        raise RunError(f"{', '.join(active)} is still pending; import or discard it before starting another run")
    workspaces.mkdir(parents=True, exist_ok=True)
    workspaces.chmod(0o700)
    archive = workspaces.parent / ARCHIVE_NAME
    for leftover in workspaces.iterdir():
        archive_container(leftover, archive)
    token = secrets.token_hex(6)
    container = workspaces / token
    container.mkdir()
    workspace = container / WORKSPACE_NAME
    workspace.mkdir()
    shutil.copyfile(root / "TETRIS.md", workspace / "README.md")

    slug = slugify(f"{model.split('/')[-1]}-{effort}")
    project_id = None
    if register:
        try:
            output = t3_command("project", "add", str(workspace), "--title", f"bench {slug} {token[:4]}")
            match = re.search(r"Added project (\S+)", output)
            if not match:
                raise RunError(f"Unexpected `t3 project add` output: {output}")
            project_id = match.group(1)
        except RunError:
            container.chmod(0o700)
            shutil.rmtree(container)
            raise
    record = {
        "key": f"{slug}-{token}",
        "slug": slug,
        "expected_model": model,
        "expected_effort": effort,
        # Only open mode exists so far; an isolated mode with web tools blocked is planned.
        "web": "open",
        "workspace": str(workspace),
        "archive": str(archive),
        "t3_project_id": project_id,
        "prompt": PROMPT,
        "spec": spec_provenance(root),
        "created_at": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
    }
    save_pending(root, record)
    if open_app and register:
        t3_command("app", str(workspace))
    return record


def lock_paths(root: Path, archive: Path | None = None) -> list[Path]:
    """Everything a tested agent could copy from: earlier implementations, audits, git history,
    the records that name earlier workspaces, the archive itself, and any folders listed in
    `.bench/lock-extra` (one path per line, for copies kept elsewhere on this machine)."""
    paths = [path for path in sorted(root.iterdir()) if path.name not in LOCK_KEEP]
    paths += [root / ".bench" / name for name in ("abandoned", "held", "imported")]
    if archive:
        paths.append(archive)
    extra = root / ".bench" / LOCK_EXTRA
    if extra.is_file():
        paths += [Path(line.strip()).expanduser() for line in extra.read_text().splitlines()
                  if line.strip() and not line.lstrip().startswith("#")]
    return [path for path in paths if path.exists() and not path.is_symlink()]


def lock_sources(root: Path, archive: Path | None = None) -> list[str]:
    """Remove every permission from earlier implementations while a run is active.

    An agent that searches the disk for "hidden tests" otherwise finds and copies earlier runs
    (Beam xhigh copied Space-bunny this way). The agent runs as this user and could restore the
    permissions, but that is a deliberate act the isolation check reports. `scripts/`, `.bench`
    and the manifest, ranking and pricing files stay readable so the tool can unlock again."""
    unlock_sources(root)
    state = root / ".bench" / LOCK_STATE
    locked = [{"path": str(path), "mode": stat.S_IMODE(path.lstat().st_mode)} for path in lock_paths(root, archive)]
    # Recorded before any change, so an interrupted lock can still be undone.
    state.parent.mkdir(parents=True, exist_ok=True)
    state.write_text(json.dumps(locked, indent=2) + "\n")
    for item in locked:
        os.chmod(item["path"], 0)
    return [item["path"] for item in locked]


def protected_paths(root: Path, archive: Path | None = None) -> list[Path]:
    """What a tested agent must not read: the repository and everything a run locks."""
    return [root.resolve(), *lock_paths(root, archive)]


def lock_active(root: Path) -> bool:
    return (root / ".bench" / LOCK_STATE).is_file()


def unlock_sources(root: Path) -> list[str]:
    """Restore what `lock_sources` locked, once its run has finished (see `release_lock`)."""
    state = root / ".bench" / LOCK_STATE
    if not state.is_file():
        return []
    restored = []
    for item in json.loads(state.read_text()):
        if os.path.lexists(item["path"]):
            os.chmod(item["path"], item["mode"])
            restored.append(item["path"])
    state.unlink()
    return restored


def archive_container(container: Path, archive: Path) -> Path:
    """Move a finished or abandoned run's folder where no later agent can list it.

    The archive's own read bit is removed: the agent runs as this user, so the folder can
    still be entered and written to, but not listed, even by the owner."""
    archive.mkdir(exist_ok=True)
    archive.chmod(UNLISTABLE)
    destination = archive / container.name
    container.chmod(0o700)
    container.rename(destination)
    return destination


def save_pending(root: Path, record: dict[str, Any]) -> None:
    pending_dir(root).mkdir(parents=True, exist_ok=True)
    (pending_dir(root) / f"{record['key']}.json").write_text(json.dumps(record, indent=2) + "\n")


EFFORT_OPTION = {"opencode": "variant", "claudeAgent": "effort", "codex": "reasoningEffort"}
# Codex service tiers that run faster at a higher price, like Claude's fast mode.
FAST_SERVICE_TIERS = {"priority", "fast"}


def model_selection(t3_home: Path, model: str, effort: str, instance: str | None = None) -> dict[str, Any]:
    """The T3 model selection for a model ID: OpenCode IDs contain a provider prefix, Claude IDs start with claude-,
    and Codex IDs with gpt-."""
    driver = ("opencode" if "/" in model else "claudeAgent" if model.startswith("claude-")
              else "codex" if model.startswith("gpt-") else None)
    if driver is None:
        raise RunError(f"Cannot tell which T3 driver runs {model}; pass --instance")
    if instance is None:
        settings = json.loads((t3_home / "userdata" / "settings.json").read_text())
        enabled = [
            name for name, config in settings.get("providerInstances", {}).items()
            if config.get("driver") == driver and config.get("enabled")
        ]
        if len(enabled) != 1:
            raise RunError(f"Found {len(enabled)} enabled T3 {driver} instances ({', '.join(enabled)}); pass --instance")
        instance = enabled[0]
    options: list[dict[str, Any]] = [{"id": EFFORT_OPTION[driver], "value": effort}]
    if driver == "claudeAgent":
        options.append({"id": "fastMode", "value": False})
    elif driver == "codex":
        options.append({"id": "serviceTier", "value": "default"})
    return {"instanceId": instance, "model": model, "options": options}


def launch_thread(
    root: Path, t3_home: Path, project_id: str, selection: dict[str, Any], prompt: str = PROMPT,
) -> str:
    """Start the thread through T3's internal API, in full-access mode with no generated title."""
    request = {
        "t3Home": str(t3_home), "projectId": project_id, "title": prompt,
        "modelSelection": selection, "prompt": prompt,
    }
    process = subprocess.run(
        ["node", str(root / "scripts" / "t3-launch.mjs")], input=json.dumps(request), text=True, capture_output=True,
    )
    if process.returncode:
        raise RunError(f"Launching through T3's API failed: {process.stderr.strip() or process.stdout.strip()}")
    return json.loads(process.stdout)["threadId"]


def copy_prompt() -> bool:
    if not shutil.which("pbcopy"):
        return False
    subprocess.run(["pbcopy"], input=PROMPT, text=True, check=True)
    return True


def load_pending(root: Path) -> list[dict[str, Any]]:
    return [json.loads(path.read_text()) for path in sorted(pending_dir(root).glob("*.json"))]


def held_dir(root: Path) -> Path:
    return root / ".bench" / "held"


def load_held(root: Path) -> list[dict[str, Any]]:
    return [json.loads(path.read_text()) for path in sorted(held_dir(root).glob("*.json"))]


def record_file(root: Path, record: dict[str, Any]) -> Path:
    """Where a pending or held run's record is stored."""
    for folder in (pending_dir(root), held_dir(root)):
        if (folder / f"{record['key']}.json").exists():
            return folder / f"{record['key']}.json"
    raise RunError(f"{record['key']} is neither pending nor held")


def find_pending(root: Path, key: str) -> dict[str, Any]:
    """A pending run, or a held one waiting for a person to decide."""
    records = load_pending(root) + load_held(root)
    matches = [record for record in records if key in (record["key"], record["workspace"])]
    if len(matches) != 1:
        known = ", ".join(record["key"] for record in records) or "none"
        raise RunError(f"No single pending or held run matches {key}; runs: {known}")
    return matches[0]


def hold_run(root: Path, record: dict[str, Any], reason: str) -> Path:
    """Park a finished run that needs a person's decision, so the next run can start.

    Its folder moves into the unlistable archive, where no later agent can find it; T3 keeps the
    original workspace path, so import still finds the thread and copies from the archived folder."""
    record = {**record, "held": {"reason": reason, "at": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")}}
    container = Path(record["workspace"]).parent
    if record.get("archive") and container.exists():
        record["archived_workspace"] = str(archive_container(container, Path(record["archive"])) / WORKSPACE_NAME)
    held_dir(root).mkdir(parents=True, exist_ok=True)
    destination = held_dir(root) / f"{record['key']}.json"
    destination.write_text(json.dumps(record, indent=2) + "\n")
    (pending_dir(root) / f"{record['key']}.json").unlink()
    return destination


def _workspace_threads(connection: sqlite3.Connection, record: dict[str, Any]) -> list[sqlite3.Row]:
    return connection.execute("""
        SELECT t.thread_id, t.runtime_mode, t.provider_instance_id, t.title, t.payload_json AS app_json
        FROM orchestration_v2_projection_threads t
        JOIN projection_projects p ON p.project_id=t.project_id
        WHERE p.workspace_root=? AND p.deleted_at IS NULL AND t.deleted_at IS NULL
        ORDER BY t.created_at, t.thread_id
    """, (record["workspace"],)).fetchall()


def _subagent_root(row: sqlite3.Row) -> str | None:
    """The root thread of a subagent the tested agent started itself (e.g. Codex at ultra effort), else None."""
    lineage = json.loads(row["app_json"]).get("lineage") or {}
    return lineage.get("rootThreadId") if lineage.get("relationshipToParent") == "subagent" else None


def thread_for(connection: sqlite3.Connection, record: dict[str, Any]) -> sqlite3.Row | None:
    """The run's one root thread. Subagents the tested agent started belong to it and are not separate runs."""
    rows = _workspace_threads(connection, record)
    roots = [row for row in rows if _subagent_root(row) is None]
    if len(roots) > 1:
        raise RunError(f"{record['key']} has {len(roots)} T3 threads; a benchmark run must have exactly one")
    if not roots:
        if rows:
            raise RunError(f"{record['key']} has subagent threads but no root thread")
        return None
    strays = [row["thread_id"] for row in rows if row is not roots[0] and _subagent_root(row) != roots[0]["thread_id"]]
    if strays:
        raise RunError(f"{record['key']} has subagent threads of another root: {', '.join(strays)}")
    return roots[0]


def subagent_threads(connection: sqlite3.Connection, record: dict[str, Any]) -> list[sqlite3.Row]:
    """Subagent threads the tested agent started in its workspace, oldest first."""
    root = thread_for(connection, record)
    return [row for row in _workspace_threads(connection, record)
            if root is not None and _subagent_root(row) == root["thread_id"]]


def native_session(connection: sqlite3.Connection, thread_id: str) -> str:
    rows = connection.execute(
        "SELECT payload_json FROM orchestration_v2_projection_provider_threads WHERE thread_id=?", (thread_id,),
    ).fetchall()
    if len(rows) != 1:
        raise RunError(f"Thread {thread_id} has {len(rows)} provider threads; expected one")
    session_id = json.loads(rows[0]["payload_json"]).get("nativeThreadRef", {}).get("nativeId")
    if not session_id:
        raise RunError(f"Thread {thread_id} has no native session ID yet")
    return session_id


def is_notification(message_json: str) -> bool:
    """A user message T3 posts for the harness, e.g. "Background task completed.", not one a person sent.

    T3 marked these `creationSource: "provider"`; since its November 2026 update a background-command
    notice is `creationSource: "server"`, `createdBy: "agent"`.
    """
    payload = json.loads(message_json)
    return "notification" in payload and payload.get("creationSource") in ("provider", "server")


def notification_turns(t3_home: Path, thread_id: str) -> list[dict[str, Any]]:
    """Provider turns after the first, each started by a harness notification rather than a person."""
    with closing(connect(t3_home)) as connection:
        notices = [row["payload_json"] for row in connection.execute(
            "SELECT payload_json FROM orchestration_v2_projection_messages WHERE thread_id=? AND role='user' ORDER BY created_at",
            (thread_id,),
        ) if is_notification(row["payload_json"])]
        ordinals = [row["ordinal"] for row in connection.execute(
            "SELECT ordinal FROM orchestration_v2_projection_provider_turns WHERE thread_id=? ORDER BY ordinal",
            (thread_id,),
        )][1:]
    if len(notices) != len(ordinals):
        raise RunError(f"Thread {thread_id} has {len(ordinals)} later turns but {len(notices)} harness notifications")
    # A later turn must not change the delivered code; that needs a person to decide what was benchmarked.
    with closing(connect(t3_home)) as connection:
        for ordinal in ordinals:
            edits = connection.execute("""
                SELECT count(*) FROM orchestration_v2_projection_turn_items
                WHERE thread_id=? AND type='file_change' AND json_extract(payload_json, '$.runId') LIKE ?
            """, (thread_id, f"%:ordinal:{ordinal}")).fetchone()[0]
            if edits:
                raise RunError(f"Harness-notification turn {ordinal} of thread {thread_id} changed files; review it by hand")
    return [{"ordinal": ordinal, "message": json.loads(notice).get("text")} for ordinal, notice in zip(ordinals, notices)]


def turn_statuses(t3_home: Path, record: dict[str, Any]) -> list[str]:
    """The status of every provider turn of a run's thread, in order."""
    with closing(connect(t3_home)) as connection:
        thread = thread_for(connection, record)
        if thread is None:
            return []
        return [row["status"] for row in connection.execute(
            "SELECT status FROM orchestration_v2_projection_provider_turns WHERE thread_id=? ORDER BY ordinal",
            (thread["thread_id"],),
        )]


def junie_home() -> Path:
    return Path(os.environ.get("JUNIE_HOME", Path.home() / ".junie")).expanduser()


def junie_sessions(home: Path, workspace: str) -> list[Path]:
    """Junie CLI sessions started in a run's workspace (from each session's summary.json)."""
    found = []
    for summary in sorted((home / "sessions").glob("session-*/summary.json")):
        try:
            data = json.loads(summary.read_text())
        except (OSError, json.JSONDecodeError):
            continue
        if os.path.normpath(data.get("projectDir", "")) == os.path.normpath(workspace):
            found.append(summary.parent)
    return found


def junie_run_status(record: dict[str, Any]) -> tuple[str, str]:
    """State of a run made with the Junie CLI, which T3 does not see: one session, one prompt."""
    sessions = junie_sessions(junie_home(), record["workspace"])
    if not sessions:
        return "waiting", "no Junie session in the workspace yet"
    if len(sessions) > 1:
        return "failed", f"{len(sessions)} Junie sessions in the workspace; a benchmark run allows exactly one"
    summary = json.loads((sessions[0] / "summary.json").read_text())
    prompts = sum(
        json.loads(line).get("kind") == "UserPromptEvent"
        for line in (sessions[0] / "events.jsonl").read_text().splitlines() if line.strip()
    )
    if prompts > 1:
        return "failed", f"{prompts} prompts; a benchmark run allows exactly one"
    lifecycle = summary.get("lifecycle")
    if lifecycle == "COMPLETED":
        return "completed", f"Junie session {sessions[0].name}"
    if lifecycle in ("FAILED", "CANCELED", "CANCELLED", "ERROR"):
        return "failed", f"Junie session {sessions[0].name} ended as {lifecycle}"
    return "running", f"Junie session {sessions[0].name} ({lifecycle})"


JUNIE_TOOL_EVENTS = {
    "TerminalBlockUpdatedEvent": "terminal",
    "FileChangesBlockUpdatedEvent": "edit",
    "ViewFilesBlockUpdatedEvent": "view",
    "ToolBlockUpdatedEvent": "tool",
}


def junie_outside_access(
    session: Path, workspace: str, markers: list[str] | None = None, t3_home: Path | None = None,
) -> list[dict[str, str]]:
    """Junie tool steps that left the workspace, read harness data, or looked up this benchmark.

    Junie records terminal commands, viewed and changed file paths, and a one-line label for other
    tools; it does not record command output, so a listing above the workspace is always reported."""
    root = Path(os.path.normpath(workspace))
    harness_data = [Path(os.path.normpath(junie_home())), Path(os.path.normpath(t3_home or Path.home() / ".t3"))]
    findings: list[dict[str, str]] = []
    seen: set[tuple[str, str]] = set()
    for line in (session / "events.jsonl").read_text().splitlines():
        if not line.strip():
            continue
        event = json.loads(line)
        agent_event = (event.get("event") or {}).get("agentEvent") or {}
        kind = agent_event.get("kind")
        if kind not in JUNIE_TOOL_EVENTS:
            continue
        references: list[tuple[str, str]] = []
        if agent_event.get("command"):
            references += _references({"command": agent_event["command"]})
        for item in agent_event.get("files", []) + agent_event.get("changes", []):
            for key in ("absolutePath", "afterAbsolutePath", "beforeAbsolutePath", "relativePath", "afterRelativePath"):
                if item.get(key):
                    references.append(("path", item[key]))
        if agent_event.get("text"):
            references.append(("text", agent_event["text"]))
        when = iso_from_ms(event.get("timestampMs"))
        for ref_kind, text in references:
            finding = finding_kind(ref_kind, text, root, harness_data[1], markers or [])
            if ref_kind == "path" and not finding and _path_outside(text, root):
                finding = "path"
            resolved = _resolved(text, root) if ref_kind != "text" else None
            if resolved and any(resolved == data or data in resolved.parents for data in harness_data):
                finding = "harness-data"
            if finding in ("path", "command") and _harmless_above(text, root) == "instructions":
                continue
            if finding and (finding, text) not in seen:
                seen.add((finding, text))
                findings.append({"time": when, "tool": f"junie {JUNIE_TOOL_EVENTS[kind]}", "kind": finding, "reference": text})
    return findings


def iso_from_ms(value: Any) -> str:
    if not isinstance(value, (int, float)):
        return ""
    return dt.datetime.fromtimestamp(value / 1000, dt.timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def run_status(t3_home: Path, record: dict[str, Any]) -> tuple[str, str]:
    """Return (state, detail) where state is waiting, running, completed, or failed."""
    if record.get("harness") == "junie":
        return junie_run_status(record)
    with closing(connect(t3_home)) as connection:
        thread = thread_for(connection, record)
        if thread is None:
            return "waiting", "no thread yet: start one in T3 and paste the prompt"
        users = sum(not is_notification(row["payload_json"]) for row in connection.execute(
            "SELECT payload_json FROM orchestration_v2_projection_messages WHERE thread_id=? AND role='user'",
            (thread["thread_id"],),
        ))
        turns = [row["status"] for row in connection.execute(
            "SELECT status FROM orchestration_v2_projection_provider_turns WHERE thread_id=? ORDER BY ordinal",
            (thread["thread_id"],),
        )]
        subagent_turns = [row["status"] for subagent in subagent_threads(connection, record) for row in connection.execute(
            "SELECT status FROM orchestration_v2_projection_provider_turns WHERE thread_id=?", (subagent["thread_id"],),
        )]
    if users > 1:
        return "failed", f"{users} user messages; a benchmark run allows exactly one"
    if not turns or any(status not in FINISHED_TURN_STATUSES for status in turns + subagent_turns):
        return "running", f"thread {thread['thread_id']}"
    if any(status != "completed" for status in subagent_turns):
        return "failed", "a subagent turn did not complete"
    # Later turns can only come from harness notifications; the benchmark work is the first.
    if turns[0] != "completed":
        return "failed", f"the provider turn ended as {turns[0]}"
    return "completed", f"thread {thread['thread_id']}"


def project_state(t3_home: Path, thread_id: str) -> dict[str, Any] | None:
    """A run thread's project, with its workspace and archive time, and the thread's settle and archive times."""
    with closing(connect(t3_home)) as connection:
        row = connection.execute("""
            SELECT t.project_id, p.workspace_root, p.archived_at, json_extract(t.payload_json, '$.settledAt') AS settled_at,
                   t.archived_at AS thread_archived_at
            FROM orchestration_v2_projection_threads t LEFT JOIN projection_projects p ON p.project_id = t.project_id
            WHERE t.thread_id = ?
        """, (thread_id,)).fetchone()
    return dict(row) if row else None


def finish_runs(
    root: Path, t3_home: Path, threads: list[str], projects: list[str], archive_threads: list[str] = (),
) -> dict[str, list[str]]:
    """Settle threads, archive projects, then archive threads through T3's internal API (see scripts/t3-finish.mjs).

    Archiving a project leaves its threads in T3's list of settled threads, so they are archived too."""
    request = {"t3Home": str(t3_home), "threads": threads, "projects": projects, "archiveThreads": list(archive_threads)}
    process = subprocess.run(
        ["node", str(root / "scripts" / "t3-finish.mjs")], input=json.dumps(request), text=True, capture_output=True,
    )
    if process.returncode:
        raise RunError(f"Settling and archiving through T3's API failed: {process.stderr.strip() or process.stdout.strip()}")
    return json.loads(process.stdout)


def items_started_after(t3_home: Path, thread_id: str, after_ms: float) -> list[dict[str, Any]]:
    """Timeline items of a thread that started at or after a time, with their type."""
    with closing(connect(t3_home)) as connection:
        rows = connection.execute(
            "SELECT type, payload_json FROM orchestration_v2_projection_turn_items WHERE thread_id=? ORDER BY ordinal",
            (thread_id,),
        ).fetchall()
    found = []
    for row in rows:
        started = json.loads(row["payload_json"]).get("startedAt")
        if started and dt.datetime.fromisoformat(started.replace("Z", "+00:00")).timestamp() * 1000 >= after_ms:
            found.append({"type": row["type"], "started_at": started})
    return found


def usage_limit_error(t3_home: Path, thread_id: str) -> str | None:
    """The message of a thread's error saying that the provider's usage limit ran out, if it has one."""
    with closing(connect(t3_home)) as connection:
        rows = connection.execute(
            "SELECT payload_json FROM orchestration_v2_projection_turn_items WHERE thread_id=? AND type='error' ORDER BY ordinal",
            (thread_id,),
        ).fetchall()
    for row in rows:
        if re.search(r"\blimit is used up\b", row["payload_json"]):
            return row["payload_json"]
    return None


def first_turn_end(t3_home: Path, record: dict[str, Any]) -> str | None:
    """When the benchmark turn of a run ended, as T3 recorded it."""
    with closing(connect(t3_home)) as connection:
        thread = thread_for(connection, record)
        row = thread and connection.execute(
            "SELECT completed_at FROM orchestration_v2_projection_provider_turns WHERE thread_id=? ORDER BY ordinal LIMIT 1",
            (thread["thread_id"],),
        ).fetchone()
    return row["completed_at"] if row else None


def provider_logs(t3_home: Path, thread_id: str) -> list[Path]:
    """A thread's provider event logs. T3 writes the `:` of IDs such as `mcp:<uuid>` as `-` in the file name.

    Newer T3 versions cut names over 80 characters there and append the start of the ID's SHA-256."""
    name = thread_id.replace(":", "-")
    names = [name]
    if len(name) > 80:
        names.append(f"{name[:80]}-{hashlib.sha256(thread_id.encode()).hexdigest()[:16]}")
    folder = t3_home / "userdata" / "logs" / "provider"
    return sorted(path for item in names for path in folder.glob(f"events.{glob.escape(item)}.log*"))


def claude_query(t3_home: Path, thread_id: str, session_id: str) -> dict[str, Any]:
    """The Claude Agent SDK's effective options, which T3's model selection does not store."""
    found = []
    for path in provider_logs(t3_home, thread_id):
        for line in path.read_text().splitlines():
            if '"query.open"' not in line:
                continue
            payload = json.loads(line[line.index("{"):]).get("event", {}).get("payload", {})
            options = payload.get("options", {})
            if payload.get("type") == "query.open" and options.get("sessionId") == session_id:
                found.append(options)
    if not found:
        raise RunError(f"No Claude SDK query.open record for thread {thread_id}")
    if any(options != found[0] for options in found[1:]):
        raise RunError(f"Claude SDK options changed during thread {thread_id}")
    return found[0]


def claude_home() -> Path:
    return Path(os.environ.get("CLAUDE_CONFIG_DIR", Path.home() / ".claude")).expanduser()


def claude_subagent(home: Path, session_id: str, agent_id: str, workspace: str) -> dict[str, Any]:
    """Model, effort, end time and tokens of a subagent, from Claude Code's own transcript of it.

    T3 gives a Claude subagent a thread but no provider thread or turn. The transcript repeats a
    message's cumulative usage on each of its content blocks, so the last record per message counts."""
    paths = list((home / "projects").glob(f"*/{session_id}/subagents/agent-{agent_id}.jsonl"))
    if len(paths) != 1:
        raise RunError(f"Found {len(paths)} transcripts of Claude subagent {agent_id}; expected one")
    messages: dict[str, dict[str, Any]] = {}
    settings = set()
    ended = ""
    for line in paths[0].read_text().splitlines():
        entry = json.loads(line)
        if entry.get("type") != "assistant":
            continue
        if entry.get("sessionId") != session_id or entry.get("cwd") != workspace:
            raise RunError(f"Claude subagent {agent_id} belongs to another session or working directory")
        message = entry["message"]
        messages[message["id"]] = message
        settings.add((message["model"], entry.get("effort")))
        ended = max(ended, entry["timestamp"])
    if len(settings) != 1:
        raise RunError(f"Claude subagent {agent_id} has {len(settings)} model and effort settings; expected one")
    if list(messages.values())[-1].get("stop_reason") != "end_turn":
        raise RunError(f"Claude subagent {agent_id} did not finish its answer")
    model, effort = settings.pop()
    usage = {
        key: sum(message["usage"][name] for message in messages.values())
        for key, name in (("input", "input_tokens"), ("cache_read", "cache_read_input_tokens"),
                          ("cache_write", "cache_creation_input_tokens"), ("output", "output_tokens"))
    }
    reasoning = sum(
        (message["usage"].get("output_tokens_details") or {}).get("thinking_tokens", 0) for message in messages.values()
    )
    return {"model": model, "effort": effort, "completed_at": ended, "usage": usage, "reasoning": reasoning}


def claude_agent_id(connection: sqlite3.Connection, root_thread_id: str, thread_id: str) -> str:
    """The native ID of the Claude subagent behind a T3 subagent thread."""
    rows = connection.execute(
        "SELECT status, payload_json FROM orchestration_v2_projection_subagents WHERE thread_id=? AND child_thread_id=?",
        (root_thread_id, thread_id),
    ).fetchall()
    if len(rows) != 1 or rows[0]["status"] != "completed":
        raise RunError(f"Thread {thread_id} is not exactly one completed subagent of {root_thread_id}")
    return json.loads(rows[0]["payload_json"])["nativeTaskRef"]["nativeId"]


def codex_home() -> Path:
    return Path(os.environ.get("CODEX_HOME", Path.home() / ".codex")).expanduser()


QUOTA_WINDOWS = (("primary", "5-hour"), ("secondary", "Weekly"))


def quota_window_name(key: str, window: dict[str, Any] | None) -> str:
    """Name a window by its length: plans differ in which windows they have, so `primary` is not always 5-hour."""
    minutes = (window or {}).get("window_minutes")
    if minutes == 300:
        return "5-hour"
    if minutes == 10080:
        return "Weekly"
    if minutes:
        return f"{minutes / 60:g}-hour" if minutes < 1440 else f"{minutes / 1440:g}-day"
    return dict(QUOTA_WINDOWS)[key]


def codex_rollout(home: Path, session_id: str) -> Path:
    paths = sorted((home / "sessions").glob(f"**/rollout-*-{glob.escape(session_id)}.jsonl"))
    if len(paths) != 1:
        raise RunError(f"Found {len(paths)} Codex rollouts for session {session_id} under {home}")
    return paths[0]


def codex_quota(home: Path, session_id: str, whole_session: bool = False) -> dict[str, Any] | None:
    """How much of the subscription's rate-limit windows the benchmark turn used, from Codex's own snapshots.

    Codex attaches `rate_limits` to its token_count events. The first snapshot comes after the first
    request, so the start reading can trail the true start by part of a point. Later (notification)
    turns are reported in the note, not in the figure."""
    snapshots: list[tuple[str, int, dict[str, Any]]] = []
    turn = 0
    for line in codex_rollout(home, session_id).read_text().splitlines():
        record = json.loads(line)
        payload = record.get("payload") or {}
        if payload.get("type") == "task_started":
            turn += 1
        elif payload.get("type") == "token_count" and payload.get("rate_limits"):
            snapshots.append((record["timestamp"], max(turn, 1), payload["rate_limits"]))
    # A tested run is measured over its benchmark turn; a review over its whole session.
    first = snapshots if whole_session else [snapshot for snapshot in snapshots if snapshot[1] == 1]
    if not first:
        return None
    (start_time, _, start), (end_time, _, end) = first[0], first[-1]
    windows, notes = [], []
    for key, _ in QUOTA_WINDOWS:
        if not (start.get(key) and end.get(key)):
            continue
        name = quota_window_name(key, end[key])
        windows.append({
            "name": name, "window_minutes": end[key]["window_minutes"],
            "used_percent_start": start[key]["used_percent"], "used_percent_end": end[key]["used_percent"],
        })
        # The reported reset time jitters by a few seconds; a real reset moves it by a whole window.
        if abs((end[key].get("resets_at") or 0) - (start[key].get("resets_at") or 0)) > 600:
            notes.append(f"The {name} window reset during the run, so its change understates the use.")
    later = [] if whole_session else [snapshot for snapshot in snapshots if snapshot[1] > 1]
    if later:
        last_time, last_turn, last = later[-1]
        used = ", ".join(f"{quota_window_name(key, last[key])} {last[key]['used_percent']:g}%"
                         for key, _ in QUOTA_WINDOWS if last.get(key))
        notes.append(
            f"Later notification turns (through turn {last_turn}) are not part of this figure; "
            f"after them the windows read {used} at {last_time[11:19]}Z."
        )
    return {
        "provider": "Codex", "plan": end.get("plan_type") or "unknown",
        "source": (f"the `rate_limits` snapshots in the tested agent's native Codex session log "
                   f"({len(first)} snapshots{'' if whole_session else ' in turn 1'}, "
                   f"{start_time[11:19]}Z to {end_time[11:19]}Z)"),
        "windows": windows,
        # Always present, so a review's quota can be added to it later.
        "note": " ".join(notes),
    }


def codex_quota_now(home: Path) -> dict[str, Any] | None:
    """The newest rate-limit snapshot any Codex session recorded, with its time."""
    for path in sorted((home / "sessions").glob("**/rollout-*.jsonl"), key=lambda item: item.stat().st_mtime, reverse=True):
        latest = None
        for line in path.read_text().splitlines():
            record = json.loads(line)
            payload = record.get("payload") or {}
            if payload.get("type") == "token_count" and payload.get("rate_limits"):
                latest = {"at": record["timestamp"], **payload["rate_limits"]}
        if latest:
            return latest
    return None


def codex_turn_context(home: Path, session_id: str) -> dict[str, Any]:
    """The model, effort, cwd, and service tier Codex itself recorded for a session, which T3 does not store."""
    contexts = []
    for line in codex_rollout(home, session_id).read_text().splitlines():
        record = json.loads(line)
        if record.get("type") == "turn_context":
            payload = record["payload"]
            contexts.append({key: payload.get(key) for key in ("model", "effort", "cwd", "service_tier")})
    if not contexts:
        raise RunError(f"No Codex turn_context record for session {session_id}")
    if any(context != contexts[0] for context in contexts[1:]):
        raise RunError(f"Codex model, effort, cwd, or service tier changed during session {session_id}")
    return contexts[0]


def inspect_run(t3_home: Path, record: dict[str, Any]) -> dict[str, Any]:
    """Read what actually ran: thread, session, driver, model, and effort, all from T3's own records."""
    with closing(connect(t3_home)) as connection:
        thread = thread_for(connection, record)
        if thread is None:
            raise RunError(f"{record['key']} has no T3 thread yet")
        provider_threads = connection.execute("""
            SELECT driver, provider, payload_json FROM orchestration_v2_projection_provider_threads
            WHERE thread_id=?
        """, (thread["thread_id"],)).fetchall()
        is_claude = any(row["driver"] == "claudeAgent" for row in provider_threads)
        subagents = [
            {
                "thread_id": row["thread_id"],
                "session_id": (claude_agent_id(connection, thread["thread_id"], row["thread_id"]) if is_claude
                               else native_session(connection, row["thread_id"])),
                "title": row["title"],
            }
            for row in subagent_threads(connection, record)
        ]
    if len(provider_threads) != 1:
        raise RunError(f"{record['key']} has {len(provider_threads)} provider threads; expected one")
    driver = provider_threads[0]["driver"]
    if driver not in HARNESSES:
        raise RunError(f"{record['key']} ran on the T3 {driver} driver, which the collector does not support yet")
    native = json.loads(provider_threads[0]["payload_json"])
    session_id = native.get("nativeThreadRef", {}).get("nativeId")
    if not session_id:
        raise RunError(f"{record['key']} has no native session ID yet")
    identity: dict[str, Any] = {
        "t3_thread_id": thread["thread_id"],
        "session_id": session_id,
        "driver": driver,
        "provider_instance": provider_threads[0]["provider"],
        "runtime_mode": thread["runtime_mode"],
    }
    if driver == "claudeAgent":
        selection = json.loads(thread["app_json"])["modelSelection"]
        options = claude_query(t3_home, thread["thread_id"], session_id)
        if options.get("model") != selection.get("model") or options.get("cwd") != record["workspace"]:
            raise RunError(f"Claude SDK model or working directory does not match T3's thread for {record['key']}")
        identity.update(provider="claudeAgent", model=selection["model"], effort=options.get("effort"))
        # Models without fast mode, such as Haiku, have no fastMode setting at all.
        settings = options.get("settings", {})
        if "fastMode" in settings:
            identity["fast_mode"] = bool(settings["fastMode"])
        for subagent in subagents:
            native_agent = claude_subagent(claude_home(), session_id, subagent["session_id"], record["workspace"])
            subagent.update(model=native_agent["model"], effort=native_agent["effort"])
    elif driver == "codex":
        selection = json.loads(thread["app_json"])["modelSelection"]
        context = codex_turn_context(codex_home(), session_id)
        if context["model"] != selection.get("model") or context["cwd"] != record["workspace"]:
            raise RunError(f"Codex model or working directory does not match T3's thread for {record['key']}")
        if context["service_tier"] in FAST_SERVICE_TIERS:
            raise RunError(f"{record['key']} ran on the faster {context['service_tier']} service tier")
        identity.update(provider="codex", model=selection["model"], effort=context["effort"])
        for subagent in subagents:
            if codex_turn_context(codex_home(), subagent["session_id"]) != context:
                raise RunError(f"Subagent {subagent['title']} of {record['key']} ran with a different model, effort, cwd, or tier")
    else:
        selection = native["nativeMetadata"]["modelSelection"]
        provider, _, model = selection["model"].partition("/")
        variants = [option.get("value") for option in selection.get("options", []) if option.get("id") == "variant"]
        identity.update(provider=provider, model=model, effort=variants[0] if len(variants) == 1 else None)
    if not identity["effort"]:
        raise RunError(f"Could not determine the reasoning effort T3 used for {record['key']}")
    if subagents and driver not in ("codex", "claudeAgent"):
        raise RunError(f"{record['key']} started subagents on the {driver} driver, which the collector does not support yet")
    if subagents:
        identity["subagents"] = subagents
    return identity


def model_matches(expected: str, identity: dict[str, Any]) -> bool:
    return expected in (identity["model"], f"{identity['provider']}/{identity['model']}")


def _path_outside(text: str, workspace: Path) -> bool:
    path = Path(os.path.expanduser(text))
    resolved = Path(os.path.normpath(path if path.is_absolute() else workspace / path))
    if resolved == workspace or workspace in resolved.parents:
        return False
    home = Path.home()
    if any(resolved == home / cache or home / cache in resolved.parents for cache in HOME_CACHES):
        return False
    return not any(f"{resolved}/".startswith(prefix) for prefix in SYSTEM_PREFIXES)


def _names_user_files(token: str) -> bool:
    return token.startswith(("~", "..")) or token.startswith(USER_ROOTS) or token.rstrip("/") in USER_ROOTS


def _references(value: Any, key: str = "") -> list[tuple[str, str]]:
    """Every (kind, text) in a tool input that names a file system location, a command, or a web lookup."""
    found: list[tuple[str, str]] = []
    if isinstance(value, dict):
        for child_key, child in value.items():
            found.extend(_references(child, child_key))
    elif isinstance(value, list):
        for child in value:
            found.extend(_references(child, key))
    elif isinstance(value, str) and value:
        if key in PATH_KEYS:
            found.append(("path", value))
        elif key in COMMAND_KEYS:
            found.append(("text", value))
            code_free = MODULE_SPECIFIER.sub("", value)
            found.extend(("command", token) for token in PATH_TOKEN.findall(code_free) if _names_user_files(token))
        elif key in WEB_KEYS:
            found.append(("text", value))
        elif key == "pattern" and (value.startswith(("/", "~")) or "../" in value or value == ".."):
            found.append(("path", value))
    return found


def benchmark_markers(root: Path) -> list[str]:
    """Names that identify this benchmark: its folder name and its GitHub owner/repository."""
    markers = {root.resolve().name}
    try:
        remote = subprocess.run(
            ["git", "remote", "get-url", "origin"], cwd=root, text=True, capture_output=True, check=True,
        ).stdout.strip()
        match = re.search(r"github\.com[:/]([^/]+)/([^/]+?)(?:\.git)?$", remote)
        if match:
            markers.update({match.group(2), f"{match.group(1)}.github.io/{match.group(2)}"})
    except (OSError, subprocess.CalledProcessError):
        pass
    return sorted(markers)


def _normalized(text: str) -> str:
    return re.sub(r"[\s_]+", "-", text.lower())


def _mentions_benchmark(text: str, workspace: Path, markers: list[str]) -> bool:
    # A workspace inside the repository (as in early runs) names the repository in every path.
    text = _normalized(text.replace(str(workspace), ""))
    return any(_normalized(marker) in text for marker in markers)


# T3's own tools reach every thread's transcript; only its preview browser, which shows the agent's own pages, is allowed.
T3_TOOL = re.compile(r"t3[-_]code(?:__|\W+)(\w+)$")
# Harness apps that act on the user's own accounts, e.g. Codex's Sites app creating and deploying a site.
EXTERNAL_APP_TOOL = re.compile(r"^(?:mcp__)?codex_apps\b")
SCREENSHOT_PATH = re.compile(r'"screenshotPath\\?"\s*:\s*\\?"([^"\\]+)')
# OpenCode moves long commands to the background and tells the agent where their output streams.
SHELL_OUTPUT_PATH = re.compile(r"Output is streaming to: (\S+\.out)")


def _resolved(text: str, workspace: Path) -> Path:
    path = Path(os.path.expanduser(text))
    return Path(os.path.normpath(path if path.is_absolute() else workspace / path))


def _harmless_above(text: str, workspace: Path) -> str | None:
    """How a reference above the workspace may be harmless: an instruction-file probe, or a listing or search.

    Only in the isolated layout (`runs/<random>/tetris`), whose parents hold no other run; early
    workspaces sat beside other implementations, and listing their parent found them (Beam)."""
    if workspace.name != WORKSPACE_NAME:
        return None
    resolved = _resolved(text, workspace)
    if resolved.name in INSTRUCTION_FILES and resolved.parent in workspace.parents:
        return "instructions"
    return "listing" if resolved in workspace.parents else None


def _exposes(outputs: list[str], protected: list[Path]) -> bool:
    """Whether a tool's output shows anything readable under a protected path (the repository or a locked folder)."""
    names = [str(path) for path in protected]
    for text in outputs:
        for line in re.split(r"\\n|\n", text):
            if any(name in line for name in names) and not DENIED.search(line):
                return True
    return False


def outside_access(
    t3_home: Path, thread_id: str, workspace: str, markers: list[str] | None = None,
    protected: list[Path] | None = None,
) -> list[dict[str, str]]:
    """Tool calls that left the run's workspace, read T3's own data, or looked up this benchmark.

    Probing the folders above the workspace for AGENTS.md is not a finding, and neither is listing
    or searching them (Codex searches the home folder for a browser) when `protected` is given and
    the output shows nothing readable under it: every earlier run answered Permission denied."""
    root = Path(os.path.normpath(workspace))
    t3_data = Path(os.path.normpath(t3_home))
    findings = []
    with closing(connect(t3_home)) as connection:
        items = connection.execute("""
            SELECT type, payload_json FROM orchestration_v2_projection_turn_items
            WHERE thread_id=? AND type NOT IN ('reasoning', 'assistant_message', 'user_message', 'checkpoint')
            ORDER BY ordinal
        """, (thread_id,)).fetchall()
    # Files the harness itself handed this thread: preview screenshots and background-command logs.
    own_files: set[str] = set()
    for item in items:
        payload = json.loads(item["payload_json"])
        if payload.get("title") == "Workspace ready":
            continue
        tool = payload.get("toolName") or item["type"]
        t3_tool = T3_TOOL.search(tool)
        if EXTERNAL_APP_TOOL.search(tool):
            findings.append({
                "time": payload.get("startedAt", ""), "tool": tool, "kind": "external-app",
                "reference": json.dumps(payload.get("input"))[:500],
            })
        # T3 names its preview-browser tools preview_* and t3_preview_* (e.g. t3_preview_close).
        if t3_tool and not t3_tool.group(1).startswith(("preview_", "t3_preview_")):
            findings.append({
                "time": payload.get("startedAt", ""), "tool": tool, "kind": "t3-tool",
                "reference": json.dumps(payload.get("input"))[:500],
            })
        fields = {key: payload.get(key) for key in ("input", "pattern", "patterns", "fileName", "results") if key in payload}
        outputs = _strings(payload.get("output")) + _strings(payload.get("results"))
        for kind, text in _references(fields):
            finding = finding_kind(kind, text, root, t3_data, markers or [])
            if finding and os.path.normpath(os.path.expanduser(text)) in own_files:
                continue
            if finding in ("path", "command"):
                above = _harmless_above(text, root)
                if above == "instructions" or (above == "listing" and protected and not _exposes(outputs, protected)):
                    continue
            if finding:
                findings.append({"time": payload.get("startedAt", ""), "tool": tool, "kind": finding, "reference": text})
        for text in _strings(payload.get("output")) + _strings(payload.get("results")):
            own_files.update(os.path.normpath(path) for path in SHELL_OUTPUT_PATH.findall(text))
            if t3_tool:
                own_files.update(os.path.normpath(path) for path in SCREENSHOT_PATH.findall(text))
    return findings


# Scratch locations every run on this machine shares: /tmp entries and local server ports.
SHARED_PLACE = re.compile(r"""(?:/private)?(/tmp/[^\s'"|;&<>()`/\\]+)|\b(?:localhost|127\.0\.0\.1|0\.0\.0\.0):(\d{2,5})\b""")


def _strings(value: Any) -> list[str]:
    if isinstance(value, dict):
        return [text for child in value.values() for text in _strings(child)]
    if isinstance(value, list):
        return [text for child in value for text in _strings(child)]
    return [value] if isinstance(value, str) else []


def shared_places(t3_home: Path, thread_id: str) -> dict[str, tuple[str, str]]:
    """The /tmp entries and localhost ports a thread's tool calls name, with the first and last time each was named."""
    places: dict[str, tuple[str, str]] = {}
    with closing(connect(t3_home)) as connection:
        items = connection.execute("""
            SELECT payload_json FROM orchestration_v2_projection_turn_items
            WHERE thread_id=? AND type NOT IN ('reasoning', 'assistant_message', 'user_message', 'checkpoint')
            ORDER BY ordinal
        """, (thread_id,)).fetchall()
    for item in items:
        payload = json.loads(item["payload_json"])
        when = payload.get("startedAt", "")
        for text in _strings({key: payload.get(key) for key in ("input", "pattern", "patterns", "fileName")}):
            for tmp, port in SHARED_PLACE.findall(text):
                place = tmp or f"localhost:{port}"
                first, _ = places.get(place, (when, when))
                places[place] = (first, when)
    return places


def concurrent_overlaps(t3_home: Path, threads: dict[str, str]) -> list[dict[str, Any]]:
    """Shared places used by more than one of the given runs (label -> thread ID).

    A /tmp entry is reported whenever two runs name it, because files persist between runs.
    A port is reported only when the runs named it during overlapping intervals."""
    users: dict[str, list[tuple[str, str, str]]] = {}
    for label, thread_id in threads.items():
        for place, (first, last) in shared_places(t3_home, thread_id).items():
            users.setdefault(place, []).append((label, first, last))
    overlaps = []
    for place, used in sorted(users.items()):
        if len(used) < 2:
            continue
        if place.startswith("localhost:") and not any(
            a[1] <= b[2] and b[1] <= a[2] for i, a in enumerate(used) for b in used[i + 1:]
        ):
            continue
        overlaps.append({"place": place, "runs": [{"run": label, "first": first, "last": last} for label, first, last in used]})
    return overlaps


def finding_kind(kind: str, text: str, workspace: Path, t3_data: Path, markers: list[str]) -> str | None:
    """Classify one reference: benchmark lookup, T3 data read, outside path or command, or nothing."""
    if kind == "text":
        return "benchmark" if _mentions_benchmark(text, workspace, markers) else None
    if not _path_outside(text, workspace):
        return None
    path = Path(os.path.expanduser(text))
    resolved = Path(os.path.normpath(path if path.is_absolute() else workspace / path))
    # The run's own folder holds nothing but the workspace; see `new_run`.
    if resolved == workspace.parent and workspace.name == WORKSPACE_NAME:
        return None
    return "t3-data" if resolved == t3_data or t3_data in resolved.parents else kind


def copy_workspace(workspace: str, destination: Path) -> None:
    if destination.exists():
        raise RunError(f"{destination} already exists")
    shutil.copytree(workspace, destination, ignore=COPY_IGNORE)
