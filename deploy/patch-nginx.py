"""Adds WebSocket forwarding to an existing nginx site for ai.degucha.com.

certbot has already rewritten that file, so it is patched in place instead of replaced.
Usage: python3 patch-nginx.py /etc/nginx/sites-available/ai.degucha.com
Does nothing when the file already has it.
"""
import sys

MAP = "map $http_upgrade $ai_arcade_connection {\n    default upgrade;\n    ''      close;\n}\n\n"
HEADERS = (
    "proxy_http_version 1.1;\n"
    "        proxy_set_header Upgrade $http_upgrade;\n"
    "        proxy_set_header Connection $ai_arcade_connection;\n"
    "        proxy_read_timeout 1h;"
)


def patch(text: str) -> str:
    if "ai_arcade_connection" in text:
        return text
    if "limit_req_zone" not in text or "proxy_http_version 1.1;" not in text:
        raise SystemExit("patch-nginx: the file does not look like the ai.degucha.com site")
    text = text.replace("limit_req_zone", MAP + "limit_req_zone", 1)
    return text.replace("proxy_http_version 1.1;", HEADERS)


if __name__ == "__main__":
    path = sys.argv[1]
    with open(path, encoding="utf-8") as f:
        before = f.read()
    after = patch(before)
    if after != before:
        with open(path, "w", encoding="utf-8") as f:
            f.write(after)
        print("patched")
