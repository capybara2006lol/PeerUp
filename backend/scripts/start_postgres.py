"""Start the Spring Boot API against PostgreSQL using ignored local settings."""

import os
import shutil
import subprocess
from pathlib import Path


backend = Path(__file__).resolve().parents[1]
environment = os.environ.copy()
local_env = backend / ".env.local"
if local_env.exists():
    for line in local_env.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            key, value = line.split("=", 1)
            environment.setdefault(key.strip(), value.strip().strip('"').strip("'"))

missing = [key for key in ("DATABASE_URL", "DATABASE_USER", "DATABASE_PASSWORD")
           if not environment.get(key)]
if missing:
    raise SystemExit("Missing database settings: " + ", ".join(missing))

if not environment.get("JAVA_HOME") and not shutil.which("java"):
    jdk_root = Path(os.environ.get("LOCALAPPDATA", "")) / "MindBoost" / "jdk"
    for candidate in sorted(jdk_root.glob("*/bin/java.exe"), reverse=True):
        environment["JAVA_HOME"] = str(candidate.parent.parent)
        environment["PATH"] = str(candidate.parent) + os.pathsep + environment.get("PATH", "")
        break

environment["SPRING_PROFILES_ACTIVE"] = "postgres"
wrapper = backend / ("mvnw.cmd" if os.name == "nt" else "mvnw")
raise SystemExit(subprocess.call([str(wrapper), "spring-boot:run"], cwd=backend, env=environment))
