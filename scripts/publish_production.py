"""Publish static files to a sub-FTP account rooted at mediserv.jp/public_html."""
from contextlib import closing
from ftplib import FTP_TLS, error_perm
from io import BytesIO
import os
from pathlib import Path
import secrets
import ssl
import time
from urllib.parse import quote
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1] / "public"
URL = "https://mediserv.jp/"
EXTENSIONS = {".html", ".css", ".js", ".map", ".svg", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".ico", ".woff", ".woff2", ".pdf"}


def files():
    paths = []
    for source in ROOT.rglob("*"):
        path = source.relative_to(ROOT)
        if source.is_symlink() or any(part.startswith(".") for part in path.parts):
            raise ValueError(f"Hidden file or symlink in public/: {path}")
        if source.is_file():
            if path.suffix.lower() not in EXTENSIONS or any(ord(c) < 32 for c in str(path)):
                raise ValueError(f"Unexpected file in public/: {path}")
            paths.append(path.as_posix())
    if "index.html" not in paths or "styles.css" not in paths:
        raise ValueError("Incomplete site")
    return sorted(paths, key=lambda p: (p == "index.html", p.endswith(".html"), p.endswith(".css"), p))


def online(path):
    target = URL + quote(path) + "?release=" + secrets.token_hex(8)
    with urlopen(target, timeout=25) as response:
        if response.status != 200 or not response.url.startswith(URL):
            raise RuntimeError(f"Unexpected HTTP response for {path}")
        return response.read()


def read_remote(ftp, path):
    data = BytesIO()
    ftp.retrbinary("RETR " + path, data.write)
    return data.getvalue()


def publish(ftp):
    paths = files()
    # Do not write until we can identify the current site at the FTP login root.
    home = read_remote(ftp, "index.html")
    if "メディサーブ株式会社".encode() not in home or online("") != home:
        raise RuntimeError("FTP root does not match https://mediserv.jp/")
    folders = {"."}
    previous = {}
    staged = {}
    installed = []
    token = secrets.token_hex(12)
    try:
        for path in paths:
            for folder in reversed(Path(path).parents):
                name = folder.as_posix()
                if name not in folders:
                    try:
                        ftp.mkd(name)
                    except error_perm as exc:
                        if not str(exc).startswith("550"):
                            raise
                        root = ftp.pwd()
                        ftp.cwd(name)
                        ftp.cwd(root)
                    folders.add(name)
            try:
                old = read_remote(ftp, path)
            except error_perm as exc:
                if not str(exc).startswith("550"):
                    raise
                # A denied read on an existing file must never be treated as a new file.
                parent = Path(path).parent.as_posix()
                if Path(path).name in {Path(item).name for item in ftp.nlst(parent)}:
                    raise
                old = None
            data = (ROOT / path).read_bytes()
            if old == data:
                continue
            previous[path] = old
            tmp = path + "." + token + ".tmp"
            staged[path] = tmp
            ftp.storbinary("STOR " + tmp, BytesIO(data))
            if read_remote(ftp, tmp) != data:
                raise RuntimeError(f"FTPS verification failed for {path}")
        if read_remote(ftp, "index.html") != home:
            raise RuntimeError("Homepage changed during preparation")
        for path in previous:
            ftp.rename(staged[path], path)
            del staged[path]
            installed.append(path)
        print(f"Replaced {len(installed)} of {len(paths)} files. Checking HTTPS.")
        checks = ["", "styles.css"] + [p for p in paths if p.endswith(".html") and p not in ("index.html", "header.html", "footer.html")]
        for path in checks:
            expected = (ROOT / (path or "index.html")).read_bytes()
            for attempt in range(3):
                try:
                    if online(path) == expected:
                        break
                except OSError:
                    if attempt == 2:
                        raise
                if attempt == 2:
                    raise RuntimeError(f"HTTPS mismatch: /{path}")
                time.sleep(3)
        print("Verified production pages and stylesheet.")
    except Exception:
        for path in reversed(installed):
            try:
                if previous[path] is None:
                    ftp.delete(path)  # Only a file created by this run.
                else:
                    ftp.storbinary("STOR " + path, BytesIO(previous[path]))
            except Exception:
                print(f"::error::Manual recovery required: {path}")
        raise
    finally:
        for tmp in staged.values():
            try:
                ftp.delete(tmp)
            except Exception:
                print(f"::warning::Could not remove staged file {tmp}")


def main():
    host = os.environ.get("XSERVER_FTP_HOST", "").strip().lower()
    user = os.environ.get("XSERVER_FTP_USER", "").strip()
    password = os.environ.get("XSERVER_FTP_PASSWORD")
    if not host.endswith((".xserver.jp", ".xserver.ne.jp", ".xbiz.ne.jp")) or not user.lower().endswith("@mediserv.jp") or not password:
        raise SystemExit("Check the Xserver host and dedicated mediserv.jp sub-FTP secrets.")
    with closing(FTP_TLS(context=ssl.create_default_context(), timeout=45)) as ftp:
        ftp.connect(host, 21)
        ftp.login(user, password)
        ftp.prot_p()
        publish(ftp)


if __name__ == "__main__":
    main()
