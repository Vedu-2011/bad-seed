"""Re-open every source URL of the 85 lists. Polite: robots.txt honored, 1 request per 2 s per host. Resumable."""
import json, os, sys, time, hashlib, subprocess, re
from concurrent.futures import ThreadPoolExecutor
from collections import OrderedDict, defaultdict
from urllib.parse import urlsplit, urljoin
from urllib.robotparser import RobotFileParser
HERE = os.path.dirname(os.path.abspath(__file__)); RAW = os.path.join(HERE, "raw")
UA = "BadSeed/1.0 (CrackleHacks public plant-list research)"
bundle = json.load(open(sys.argv[1]))
urls = OrderedDict((e["source_url"], 1) for e in sorted(bundle["entries"], key=lambda e: (e["state"], e["list_name"], e["source_url"])))
last, robots = {}, {}
def get(url, out):
    host = urlsplit(url).netloc
    time.sleep(max(0, 2 - (time.monotonic() - last.get(host, 0))))
    hdr = out + ".hdr"
    p = subprocess.run(["curl", "-sS", "--globoff", "--max-time", "60", "--max-filesize", "40000000", "-A", UA, "-D", hdr, "-o", out, "-w", "%{http_code}\t%{content_type}\t%{redirect_url}", url], capture_output=True, text=True)
    last[host] = time.monotonic()
    code, ctype, redir = (p.stdout.split("\t") + ["", "", ""])[:3]
    lm = ""
    if os.path.exists(hdr):
        m = re.search(r"(?im)^last-modified:\s*(.+?)\s*$", open(hdr, errors="replace").read()); lm = m[1] if m else ""
    return int(code or 0), ctype, redir, lm, p.stderr.strip()
def allowed(url):
    o = "{0.scheme}://{0.netloc}".format(urlsplit(url))
    if o not in robots:
        rp = RobotFileParser(); u = o + "/robots.txt"; f = os.path.join(RAW, "robots-" + urlsplit(url).netloc.replace(":", "_"))
        code = 0
        for _ in range(5):
            code, _, redir, _, _ = get(u, f)
            if code in (301, 302, 303, 307, 308) and redir: u = redir; continue
            break
        txt = open(f, errors="replace").read() if code == 200 and os.path.exists(f) else ""
        if code == 200 and "<html" not in txt[:2000].lower(): rp.parse(txt.splitlines())
        elif code in (401, 403): rp.disallow_all = True
        else: rp.parse([])
        rp.modified(); robots[o] = (rp, code)
    rp, code = robots[o]
    return rp.can_fetch(UA, url), code
def one(url):
    key = hashlib.sha1(url.encode()).hexdigest()[:12]; meta = os.path.join(RAW, key + ".json")
    if os.path.exists(meta): return json.load(open(meta))
    r = {"url": url, "key": key, "opened": time.strftime("%Y-%m-%d %H:%M %Z")}; t = url; chain = []
    for _ in range(8):
        ok, rc = allowed(t); r["robots_status"] = rc
        if not ok: r.update(status="robots", final_url=t); break
        code, ct, redir, lm, err = get(t, os.path.join(RAW, key + ".bin"))
        if code in (301, 302, 303, 307, 308) and redir: chain.append(code); t = urljoin(t, redir); continue
        f = os.path.join(RAW, key + ".bin")
        r.update(status=code, content_type=ct, last_modified=lm, error=err, final_url=t, redirects=chain, size=os.path.getsize(f) if os.path.exists(f) else 0,
                 sha256=hashlib.sha256(open(f, "rb").read()).hexdigest() if os.path.exists(f) else None); break
    json.dump(r, open(meta, "w"), indent=1); return r
g = defaultdict(list)
for u in urls: g[urlsplit(u).netloc].append(u)
def grp(us):
    for u in us:
        r = one(u); print(r["status"], r.get("robots_status"), r.get("size"), r.get("content_type"), u[:110], r.get("error", ""), flush=True)
with ThreadPoolExecutor(5) as ex: list(ex.map(grp, g.values()))
