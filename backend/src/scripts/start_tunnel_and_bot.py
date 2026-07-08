import os
import re
import sys
import subprocess
import time
def update_env_file(url):
    env_path = os.path.join(os.path.dirname(__file__), "..", ".env")
    if not os.path.exists(env_path):
        print(f"[Error] .env file not found at {env_path}")
        return False
        
    with open(env_path, "r", encoding="utf-8") as f:
        lines = f.readlines()
        
    updated_cors = False
    updated_frontend = False
    
    for i, line in enumerate(lines):
        if line.strip().startswith("FRONTEND_URL="):
            lines[i] = f"FRONTEND_URL={url}\n"
            updated_frontend = True
        elif line.strip().startswith("CORS_ORIGINS="):
            lines[i] = f"CORS_ORIGINS='[\"http://localhost:5173\", \"{url}\"]'\n"
            updated_cors = True
            
    if not updated_frontend:
        lines.append(f"\nFRONTEND_URL={url}\n")
    if not updated_cors:
        lines.append(f"CORS_ORIGINS='[\"http://localhost:5173\", \"{url}\"]'\n")
        
    with open(env_path, "w", encoding="utf-8") as f:
        f.writelines(lines)
    print(f"[Tunnel] Successfully updated .env: FRONTEND_URL={url}")
    return True
def restart_docker_web():
    backend_dir = os.path.join(os.path.dirname(__file__), "..", "..")
    print("[Docker] Restarting web service...")
    try:
        subprocess.run(["docker", "compose", "restart", "web"], cwd=backend_dir, check=True)
        print("[Docker] Web service restarted successfully.")
    except Exception as e:
        print(f"[Docker] Error restarting web service: {e}")
def run_tunnel():
    # Command to run SSH tunnel with keepalive
    cmd = [
        "ssh",
        "-o", "StrictHostKeyChecking=no",
        "-o", "ServerAliveInterval=30",
        "-o", "ServerAliveCountMax=3",
        "-R", "80:localhost:5173",
        "nokey@localhost.run"
    ]
    
    print("[Tunnel] Starting SSH tunnel to localhost.run...")
    proc = subprocess.Popen(
        cmd,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        bufsize=1
    )
    
    tunnel_url = None
    # Read output line by line to extract the HTTPS URL
    while True:
        line = proc.stdout.readline()
        if not line:
            break
        print(f"[Tunnel Stdout] {line.strip()}")
        
        # Look for the .lhr.life tunneled url
        match = re.search(r"https://[a-zA-Z0-9-.]+\.lhr\.life", line)
        if match:
            tunnel_url = match.group(0)
            print(f"[Tunnel] Active tunnel URL found: {tunnel_url}")
            break
            
    if not tunnel_url:
        print("[Tunnel Error] Could not find tunnel URL in stdout.")
        proc.terminate()
        return None
        
    return proc, tunnel_url
def main():
    res = run_tunnel()
    if not res:
        sys.exit(1)
    tunnel_proc, url = res
        
    # Update env and restart docker container
    if update_env_file(url):
        restart_docker_web()
        
    # Start the bot
    backend_dir = os.path.join(os.path.dirname(__file__), "..", "..")
    print("[Bot] Starting Telegram bot...")
    
    # Set PYTHONPATH to include src directory
    env = os.environ.copy()
    env["PYTHONPATH"] = os.path.join(backend_dir, "src")
    
    try:
        subprocess.run(
            [sys.executable, "src/app/telegram/run_bot.py"],
            cwd=backend_dir,
            env=env
        )
    except KeyboardInterrupt:
        print("[Bot] Stopping...")
    finally:
        print("[Tunnel] Closing SSH tunnel...")
        tunnel_proc.terminate()
        tunnel_proc.wait()
if __name__ == "__main__":
    main()
