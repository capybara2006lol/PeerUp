"""Start the local Java API with credentials from the ignored .env.local file."""

import argparse
import os
import shutil
import subprocess
import tempfile
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=8080)
    args = parser.parse_args()

    env = os.environ.copy()
    for line in (ROOT / ".env.local").read_text(encoding="utf-8-sig").splitlines():
        if "=" not in line or line.lstrip().startswith("#"):
            continue
        key, value = line.split("=", 1)
        env[key.strip()] = value.strip().strip('"').strip("'")
    env["SPRING_PROFILES_ACTIVE"] = "postgres"
    env["SERVER_ADDRESS"] = "127.0.0.1"
    env["SERVER_PORT"] = str(args.port)

    jar = ROOT / "target" / "peerup-backend-0.0.1-SNAPSHOT.jar"
    bundled_jdks = sorted((Path(os.environ.get("LOCALAPPDATA", "")) / "MindBoost" / "jdk").glob("jdk-*/bin/java.exe"))
    java = os.environ.get("PEERUP_JAVA")
    if not java and os.environ.get("JAVA_HOME"):
        java = str(Path(os.environ["JAVA_HOME"]) / "bin" / "java.exe")
    java = java or shutil.which("java") or (str(bundled_jdks[-1]) if bundled_jdks else None)
    if not java:
        raise SystemExit("Java 21 не найдена. Укажите PEERUP_JAVA или JAVA_HOME.")
    log_path = Path(tempfile.gettempdir()) / f"peerup-api-{args.port}.log"
    with log_path.open("ab") as log:
        process = subprocess.Popen(
            [java, "-jar", str(jar)], cwd=ROOT, env=env,
            stdin=subprocess.DEVNULL, stdout=log, stderr=subprocess.STDOUT,
            creationflags=subprocess.CREATE_NO_WINDOW,
        )
    print(f"API_PID={process.pid} LOG={log_path}")


if __name__ == "__main__":
    main()
