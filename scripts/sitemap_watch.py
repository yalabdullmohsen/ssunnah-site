#!/usr/bin/env python3
"""Read-only observation of Sunnah's public sitemap; no indexing requests."""
import argparse
import hashlib
import json
import os
import re
import time
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

URL = "https://ssunnah.com/sitemap.xml"
ORIGIN = "https://ssunnah.com"
NS = "{http://www.sitemaps.org/schemas/sitemap/0.9}"
IMAGE = "{http://www.google.com/schemas/sitemap-image/1.1}"
PUBLIC = set("quran prophets ramadan adhkar features prayer-times lessons khatma press mushaf arbaeen-nawawi hadith download wird hifz-review game android sources prayer-method corrections free hijri embed partners students releases quiz".split())
DENY = set("admin api internal dashboard portal login signin signup account user users employees coordinators checkout cart orders payment payments private secret secrets files storage downloads".split())
MAX_BYTES = 2 * 1024 * 1024

def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(",", ":")).encode()).hexdigest()

def observe(data):
    if not data or len(data) > MAX_BYTES or re.search(rb"<!\s*(DOCTYPE|ENTITY)", data, re.I):
        raise ValueError("invalid sitemap")
    root = ET.fromstring(data)
    if root.tag != NS + "urlset":
        raise ValueError("invalid root")
    rows = {}
    for row in root:
        if row.tag != NS + "url":
            raise ValueError("invalid row")
        loc = row.findall(NS + "loc")
        if len(loc) != 1 or not loc[0].text:
            raise ValueError("invalid page")
        url = loc[0].text
        if not re.fullmatch(r"https://ssunnah\.com/(?:[A-Za-z0-9_-]+/)*", url) or url in rows:
            raise ValueError("noncanonical or duplicate page")
        parts = url[len(ORIGIN):].strip("/").split("/") if url != ORIGIN + "/" else []
        if parts and (parts[0] not in PUBLIC or any(p.lower() in DENY for p in parts)):
            raise ValueError("outside public scope")
        last = row.findall(NS + "lastmod")
        if len(last) > 1 or (last and not re.fullmatch(r"\d{4}-\d{2}-\d{2}(?:T[0-9:Z.+-]+)?", last[0].text or "")):
            raise ValueError("invalid lastmod")
        images = []
        for image in row.findall(IMAGE + "image"):
            refs = image.findall(IMAGE + "loc")
            if len(refs) != 1 or not re.fullmatch(r"https://ssunnah\.com/assets/[A-Za-z0-9_./-]+\.(?:webp|jpg|jpeg|png|svg|avif|gif|ico)(?:\?v=[A-Za-z0-9_.-]+)?", refs[0].text or ""):
                raise ValueError("invalid image reference")
            if any(p in (".", "..") for p in refs[0].text.split("/")[3:]):
                raise ValueError("unsafe image")
            images.append(refs[0].text)
        if any(c.tag not in (NS+"loc", NS+"lastmod", IMAGE+"image") for c in row):
            raise ValueError("unrecognized row field")
        rows[url] = [last[0].text if last else None, sorted(set(images))]
    if not rows:
        raise ValueError("empty sitemap")
    return {"count": len(rows), "fingerprint": digest(rows)}

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kw):
        return None

def fetch():
    op = urllib.request.build_opener(NoRedirect())
    req = urllib.request.Request(URL, headers={"User-Agent":"SunnahPublicSitemapMonitor/1.0","Accept":"application/xml,text/xml","Cache-Control":"no-cache"})
    with op.open(req, timeout=12) as res:
        if res.status != 200 or res.geturl() != URL:
            raise ValueError("unexpected response")
        return res.read(MAX_BYTES + 1)

def state_valid(s):
    if not isinstance(s, dict) or set(s) != {"v", "good", "failures", "retry_at"} or s["v"] != 1:
        return False
    g = s["good"]
    return (g is None or (isinstance(g, dict) and set(g) == {"count", "fingerprint"} and type(g["count"]) is int and g["count"] > 0 and isinstance(g["fingerprint"], str) and re.fullmatch(r"[a-f0-9]{64}", g["fingerprint"]))) and type(s["failures"]) is int and 0 <= s["failures"] <= 4 and type(s["retry_at"]) is int and s["retry_at"] >= 0

def check(previous, expected, get, now):
    old = previous if state_valid(previous) else {"v":1,"good":None,"failures":0,"retry_at":0}
    if old["retry_at"] > now:
        return old, {"status":"backoff", "last_good":old["good"], "retry_at":old["retry_at"]}, False
    try:
        live = observe(get())
    except (OSError, ValueError, ET.ParseError):
        n = min(old["failures"]+1, 4)
        delay = min(600 * (2**(n-1)), 3600)
        new = {"v":1,"good":old["good"],"failures":n,"retry_at":now+delay}
        return new, {"status":"unavailable", "last_good":old["good"], "retry_at":new["retry_at"]}, True
    kind = "bootstrap" if old["good"] is None else "unchanged" if old["good"] == live else "changed"
    new = {"v":1,"good":live,"failures":0,"retry_at":0}
    return new, {"status":kind,"observed":live,"matches_checkout":live==expected}, new != old

def main():
    p=argparse.ArgumentParser()
    p.add_argument("state",type=Path)
    p.add_argument("source",type=Path)
    args=p.parse_args()
    try:
        expected=observe(args.source.read_bytes())
    except (OSError, ValueError, ET.ParseError):
        raise SystemExit("checkout sitemap invalid; refusing observation")
    try:
        old=json.loads(args.state.read_text())
    except (OSError, ValueError):
        old=None
    state, result, save=check(old,expected,fetch,int(time.time()))
    print(json.dumps({"kind":"sunnah_public_sitemap_observation_v1","matches_checkout":None,**result}, sort_keys=True))
    if save:
        args.state.write_text(json.dumps(state,sort_keys=True))
    if out:=os.environ.get("GITHUB_OUTPUT"):
        with open(out,"a") as f:
            f.write("save="+str(save).lower()+"\nkey="+digest(state)+"\n")
    # Cache/observer opportunity only. No index status, no engine receipts.
if __name__ == "__main__":
    main()
