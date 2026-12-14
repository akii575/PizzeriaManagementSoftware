#!/usr/bin/env python3
"""agent-monitor :: hook per agenti in cloud (Claude Code on the web, Copilot cloud agent).

Legge il JSON dell'evento da stdin e manda lo stato al pannello tramite ntfy.
Il topic NON sta nel repository: arriva dalla variabile d'ambiente AM_TOPIC
(impostata nell'ambiente cloud di Claude Code o nell'environment "copilot" su GitHub).
Senza AM_TOPIC lo script non fa nulla. Non blocca mai l'agente: esce sempre con 0.

Uso: python3 .agent-monitor/agent-status.py <claude|copilot> [evento]

Aggiornamento automatico: se il sito del pannello (AM_DASHBOARD) e' raggiungibile, lo script
scarica da li' la versione piu' recente (hooks/agent-status.py) e la usa al posto di questa.
Se il sito non e' raggiungibile usa questa copia. Disattivabile con AM_NO_UPDATE=1.
"""
import json, os, re, subprocess, sys, time, urllib.error, urllib.parse, urllib.request

AGENT = sys.argv[1] if len(sys.argv) > 1 else "claude"
EVENT_ARG = sys.argv[2] if len(sys.argv) > 2 else ""
TOPIC = os.environ.get("AM_TOPIC", "").strip()
SERVER = os.environ.get("AM_SERVER", "https://ntfy.sh").rstrip("/")
DASH = os.environ.get("AM_DASHBOARD", "https://agent-monitor-dream.vercel.app/")
STATE_DIR = os.path.join(os.environ.get("TMPDIR", "/tmp"), "agent-monitor")
VERSION = 3


def short(s, n=90):
    s = re.sub(r"\s+", " ", str(s or "")).strip()
    return s if len(s) <= n else s[: n - 3] + "..."


def g(o, *names):
    if not isinstance(o, dict):
        return None
    for n in names:
        v = o.get(n)
        if v not in (None, ""):
            return v
    return None


def dur(ms):
    s = int(ms / 1000)
    if s < 60:
        return f"{s}s"
    m = s // 60
    return f"{m}m{s % 60:02d}s" if m < 60 else f"{m // 60}h{m % 60:02d}m"


def send(body):
    # Le sessioni cloud escono da IP condivisi: ntfy a volte risponde 429 (troppe richieste).
    # Riprova con attesa crescente invece di perdere l'evento (gli hook sono asincroni).
    data = json.dumps(body).encode()
    for wait in (0, 1, 2, 4, 6):
        if wait:
            time.sleep(wait)
        try:
            req = urllib.request.Request(SERVER + "/", data=data, method="POST",
                                         headers={"Content-Type": "application/json"})
            urllib.request.urlopen(req, timeout=5).read()
            return True
        except urllib.error.HTTPError as e:
            if e.code not in (429, 500, 502, 503, 504):
                return False
        except Exception:
            pass
    return False


def git(cwd, *args):
    try:
        return subprocess.run(["git", "-C", cwd, *args], capture_output=True, text=True, timeout=5).stdout.strip()
    except Exception:
        return ""


def run_latest():
    """Se sul sito c'e' una versione piu' nuova dello script, esegue quella (cache 30 min)."""
    if os.environ.get("AM_NO_UPDATE") or os.environ.get("AM_IS_LATEST") or not TOPIC:
        return
    os.makedirs(STATE_DIR, exist_ok=True)
    cache = os.path.join(STATE_DIR, "latest.py")
    fail = os.path.join(STATE_DIR, "latest.fail")
    now = time.time()
    code = None
    try:
        if os.path.exists(cache) and now - os.path.getmtime(cache) < 1800:
            code = open(cache).read()
        elif not (os.path.exists(fail) and now - os.path.getmtime(fail) < 1800):
            try:
                code = urllib.request.urlopen(DASH.rstrip("/") + "/hooks/agent-status.py", timeout=3).read().decode()
                if "def main(" not in code:
                    raise ValueError("risposta non valida")
                open(cache, "w").write(code)
            except Exception:
                open(fail, "w").write(str(now))  # sito non raggiungibile: riprova tra 30 min
                code = None
        m = re.search(r"^VERSION = (\d+)", code or "", re.M)
        if not m or int(m.group(1)) <= VERSION:
            return
        os.environ["AM_IS_LATEST"] = "1"
        exec(compile(code, cache, "exec"), {"__name__": "__main__", "__file__": cache})
    except SystemExit:
        raise
    except Exception:
        return  # qualsiasi problema: si usa questa copia
    sys.exit(0)


def github_link(cwd):
    """Link GitHub al branch su cui lavora l'agente (o al repo), per il click della notifica."""
    slug = os.environ.get("GITHUB_REPOSITORY", "")
    if not slug:
        m = re.search(r"[:/]([^/:]+)/([^/]+?)(?:\.git)?/?$", git(cwd, "remote", "get-url", "origin"))
        if m:
            slug = f"{m.group(1)}/{m.group(2)}"
    if not slug:
        return ""
    br = git(cwd, "rev-parse", "--abbrev-ref", "HEAD")
    if br and br not in ("HEAD", "main", "master"):
        return f"https://github.com/{slug}/branches/all?query={urllib.parse.quote(br)}"
    return f"https://github.com/{slug}"


def main():
    if not TOPIC:
        return
    raw = sys.stdin.read() if not sys.stdin.isatty() else ""
    try:
        j = json.loads(raw) if raw.strip() else {}
    except Exception:
        j = {}
    ev = EVENT_ARG or g(j, "hook_event_name", "hookEventName") or ""
    k = ev.lower()
    cwd = g(j, "cwd") or os.getcwd()
    project = os.path.basename(cwd.rstrip("/")) or "repo"
    repo = os.environ.get("GITHUB_REPOSITORY", "").split("/")[-1]
    if repo:
        project = repo
    sid = str(g(j, "session_id", "sessionId") or os.environ.get("CLAUDE_CODE_SESSION_ID") or project)
    tool = g(j, "tool_name", "toolName") or ""
    tin = g(j, "tool_input", "toolInput", "toolArgs", "tool_args")
    if isinstance(tin, str):
        try:
            tin = json.loads(tin)
        except Exception:
            pass
    target = ""
    v = g(tin, "command", "file_path", "filePath", "path", "pattern", "url", "query", "description", "prompt")
    if v:
        v = str(v)
        if "/" in v and " " not in v:
            v = os.path.basename(v)
        target = short(v, 70)

    os.makedirs(STATE_DIR, exist_ok=True)
    stf = os.path.join(STATE_DIR, re.sub(r"[^\w\-]", "_", f"{AGENT}_{sid}") + ".json")
    try:
        st = json.load(open(stf))
    except Exception:
        st = {"status": "", "last": 0, "pending": 0, "promptAt": 0}
    now = int(time.time() * 1000)

    status = detail = lvl = ""
    alert = throttle = False
    n = 0
    if k == "sessionstart":
        status, detail = "start", "sessione avviata (cloud)"
    elif k in ("userpromptsubmit", "userpromptsubmitted"):
        pr = g(j, "prompt", "userPrompt")
        if isinstance(pr, str) and pr.strip().startswith("{"):
            try:
                pr = json.loads(pr)
            except Exception:
                pass
        if isinstance(pr, dict):  # Copilot a volte passa {"userRequest": ..., "assistantResponse": ...}
            pr = g(pr, "userRequest", "prompt", "text") or ""
        status, detail = "working", "> " + short(pr, 80)
        st["promptAt"] = now
    elif re.search(r"ask_?user|askuserquestion|request_?user_?input", tool, re.I) and k in ("pretooluse", "posttooluse"):
        if k == "pretooluse":  # la domanda parte: l'agente aspetta te
            q = g(tin, "question", "message", "prompt", "text") if isinstance(tin, dict) else None
            status, detail, alert = "input", "ti chiede: " + (short(q, 100) or "una risposta"), True
        else:
            status, detail = "working", "risposta ricevuta, riprende"
    elif k == "pretooluse":
        return  # registrato solo per intercettare le domande: gli altri tool li conta postToolUse
    elif k == "posttooluse":
        status, detail, throttle, n = "working", f"{tool} {target}".strip(), True, 1
    elif k == "posttoolusefailure":
        err = g(j, "error", "errorMessage", "tool_error")
        if isinstance(err, dict):
            err = err.get("message")
        status, lvl, detail = "working", "warn", f"{tool} fallito: {short(err, 60)}"
    elif k in ("subagentstart", "subagentstop"):
        if st.get("status") in ("done", "end", "error"):
            return  # un subagente che chiude dopo la fine del turno non deve rimettere "lavora"
        status, detail, throttle = "working", "subagente " + ("avviato" if k == "subagentstart" else "finito"), True
    elif k == "notification":
        nt = str(g(j, "notification_type", "notificationType") or "")
        if re.search(r"idle|complet|done", nt):
            return
        status, detail, alert = "input", short(g(j, "message", "title"), 100) or "serve la tua attenzione", True
    elif k in ("stop", "agentstop"):
        status, detail, alert = "done", short(g(j, "last_assistant_message", "lastAssistantMessage"), 110) or "turno completato", True
    elif k == "stopfailure":
        e = g(j, "error", "error_message", "errorMessage", "message")
        if isinstance(e, dict):
            e = e.get("message") or e.get("type")
        status, detail, alert = "error", "errore: " + short(e, 90), True
    elif k == "erroroccurred":
        e = g(j, "error", "message")
        if isinstance(e, dict):
            e = e.get("message") or e.get("name")
        status, detail, alert = "error", "errore: " + short(e, 90), True
    elif k == "sessionend":
        r = g(j, "reason")
        status, detail = "end", "sessione chiusa" + (f" ({r})" if r else "")
    if not status:
        return

    if throttle and st.get("status") == status and now - int(st.get("last", 0)) < 12000:
        st["pending"] = int(st.get("pending", 0)) + n
        json.dump(st, open(stf, "w"))
        return
    sent_n = n + int(st.get("pending", 0))
    st.update(status=status, last=now, pending=0)

    extra = {}
    if status == "done":
        parts = []
        if st.get("promptAt"):
            extra["dur"] = now - int(st["promptAt"])
            parts.append(dur(extra["dur"]))
        if git(cwd, "rev-parse", "--is-inside-work-tree") == "true":
            ss = git(cwd, "diff", "--shortstat", "HEAD")
            f = int((re.search(r"(\d+) files? changed", ss) or [0, 0])[1])
            a = int((re.search(r"(\d+) insertions?", ss) or [0, 0])[1])
            d = int((re.search(r"(\d+) deletions?", ss) or [0, 0])[1])
            new = len([x for x in git(cwd, "ls-files", "--others", "--exclude-standard").splitlines() if x])
            br = git(cwd, "rev-parse", "--abbrev-ref", "HEAD")
            if f or new:
                parts.append(f"{f + new} file +{a} -{d}" + (f" ({new} nuovi)" if new else ""))
                extra["git"] = {"files": f + new, "add": a, "del": d, "new": new}
            elif br:
                parts.append(f"branch {br}")
        if parts:
            extra["sum"] = " | ".join(parts)
            detail = f"[{extra['sum']}] {detail}"
        st["promptAt"] = 0
    try:
        json.dump(st, open(stf, "w"))
        if k == "sessionend":
            os.remove(stf)
    except Exception:
        pass

    payload = {"v": 2, "a": AGENT, "e": ev, "s": status, "p": project, "c": "", "sid": sid[:12], "d": detail,
               "h": "cloud", "t": now, **extra}
    if lvl:
        payload["lvl"] = lvl
    if sent_n:
        payload["n"] = sent_n
    send({"topic": TOPIC, "message": json.dumps(payload, separators=(",", ":"))})

    if alert:
        tags = {"done": ["white_check_mark"], "error": ["x"], "input": ["raised_hand"]}.get(status, ["robot"])
        prio = {"error": 5, "input": 4}.get(status, 3)
        lbl = {"done": "finito", "error": "ERRORE", "input": "ti aspetta"}.get(status, status)
        panel = f"{DASH}#t={TOPIC}"
        link = github_link(cwd)
        body = {"topic": TOPIC + "-alert", "title": f"{AGENT} (cloud) - {project} - {lbl}", "message": detail or lbl,
                "tags": tags, "priority": prio, "click": link or panel,
                "actions": [{"action": "view", "label": "Pannello", "url": panel}]}
        if link:
            body["actions"].append({"action": "view", "label": "GitHub", "url": link})
        send(body)


if __name__ == "__main__":
    try:
        run_latest()
        main()
    except Exception:
        pass
    sys.exit(0)
