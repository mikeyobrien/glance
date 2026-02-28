import json
import socket
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request


def free_port() -> int:
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    sock.bind(("127.0.0.1", 0))
    port = sock.getsockname()[1]
    sock.close()
    return port


def main() -> int:
    if len(sys.argv) != 3:
        raise RuntimeError("usage: serve_lifecycle_probe.py <tonic_bin> <project_path>")

    tonic_bin = sys.argv[1]
    project_path = sys.argv[2]

    port = free_port()
    serve_cmd = [
        tonic_bin,
        "run",
        project_path,
        "serve",
        "--host",
        "0.0.0.0",
        "--port",
        str(port),
    ]

    with tempfile.NamedTemporaryFile(prefix="glance-serve-", suffix=".log", delete=False) as log_file:
        log_path = log_file.name

    proc = subprocess.Popen(
        serve_cmd,
        stdout=subprocess.DEVNULL,
        stderr=open(log_path, "w", encoding="utf-8"),
    )
    base = f"http://127.0.0.1:{port}"

    try:
        # Startup probe
        for _ in range(100):
            try:
                with urllib.request.urlopen(base + "/health", timeout=0.5) as response:
                    if response.status == 200:
                        break
            except Exception:
                time.sleep(0.05)
        else:
            raise RuntimeError("serve did not become healthy")

        # Ensure no Node runtime dependency appears in the product process tree.
        # `ps --ppid` exits 1 when there are no children; treat that as valid.
        ps_result = subprocess.run(
            ["ps", "--ppid", str(proc.pid), "-o", "comm="],
            text=True,
            capture_output=True,
            check=False,
        )
        if ps_result.returncode not in (0, 1):
            raise RuntimeError("ps probe failed while checking serve child processes")
        children = ps_result.stdout or ""
        if "node" in children.lower():
            raise RuntimeError("unexpected node child process under serve runtime")

        # Create
        payload = json.dumps(
            {
                "content": "serve-e2e-content",
                "contentType": "text",
                "ttlSeconds": 3600,
                "burnAfterRead": False,
            }
        ).encode("utf-8")
        create_request = urllib.request.Request(
            base + "/v1/renders",
            data=payload,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(create_request, timeout=2) as create_response:
            if create_response.status != 201:
                raise RuntimeError("expected 201 from create endpoint")
            created = json.loads(create_response.read().decode("utf-8"))

        render_id = created.get("id")
        if not isinstance(render_id, str) or not render_id.startswith("glance_"):
            raise RuntimeError("create response missing valid id")

        # Status
        with urllib.request.urlopen(base + "/v1/renders/" + render_id, timeout=2) as status_response:
            if status_response.status != 200:
                raise RuntimeError("expected 200 from status endpoint")
            status_payload = json.loads(status_response.read().decode("utf-8"))
            if status_payload.get("status") != "ready":
                raise RuntimeError("expected status endpoint to report ready")

        # View
        with urllib.request.urlopen(base + "/p/" + render_id, timeout=2) as view_response:
            if view_response.status != 200:
                raise RuntimeError("expected 200 from view endpoint")
            body = view_response.read().decode("utf-8")
            if "serve-e2e-content" not in body:
                raise RuntimeError("view response body missing created content")

        # Revoke
        revoke_request = urllib.request.Request(base + "/v1/renders/" + render_id, method="DELETE")
        with urllib.request.urlopen(revoke_request, timeout=2) as revoke_response:
            if revoke_response.status != 200:
                raise RuntimeError("expected 200 from revoke endpoint")

        return 0
    except Exception as err:
        with open(log_path, "r", encoding="utf-8") as log_reader:
            server_log = log_reader.read().strip()
        raise RuntimeError(f"serve lifecycle probe failed: {err}; server_log={server_log}")
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=2)
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.wait(timeout=2)


if __name__ == "__main__":
    raise SystemExit(main())
