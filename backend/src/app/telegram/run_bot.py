import os
import sys
import re
import subprocess
import logging
import asyncio

backend_src = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
if backend_src not in sys.path:
    sys.path.append(backend_src)

def kill_other_bot_processes():
    try:
        if sys.platform == "win32":
            cmd = "Get-CimInstance Win32_Process -Filter \"name = 'python.exe'\" | Select-Object ProcessId, CommandLine | ConvertTo-Json"
            proc = subprocess.run(["powershell", "-Command", cmd], capture_output=True, text=True)
            if proc.returncode == 0 and proc.stdout.strip():
                import json
                data = json.loads(proc.stdout)
                if not isinstance(data, list):
                    data = [data]
                curr_pid = os.getpid()
                for p in data:
                    pid = p.get("ProcessId")
                    cmdline = p.get("CommandLine") or ""
                    if pid and pid != curr_pid and "run_bot.py" in cmdline:
                        print(f"[Bot] Terminating duplicate bot process (PID {pid})...")
                        subprocess.run(["taskkill", "/F", "/PID", str(pid)], capture_output=True)
    except Exception as e:
        print(f"[Bot Warning] Failed to clean duplicate bot processes: {e}")

def kill_other_ssh_tunnels():
    try:
        if sys.platform == "win32":
            cmd = "Get-CimInstance Win32_Process -Filter \"name = 'ssh.exe'\" | Select-Object ProcessId, CommandLine | ConvertTo-Json"
            proc = subprocess.run(["powershell", "-Command", cmd], capture_output=True, text=True)
            if proc.returncode == 0 and proc.stdout.strip():
                import json
                data = json.loads(proc.stdout)
                if not isinstance(data, list):
                    data = [data]
                for p in data:
                    pid = p.get("ProcessId")
                    cmdline = p.get("CommandLine") or ""
                    if pid and "localhost.run" in cmdline:
                        print(f"[Tunnel] Terminating duplicate SSH tunnel (PID {pid})...")
                        subprocess.run(["taskkill", "/F", "/PID", str(pid)], capture_output=True)
    except Exception as e:
        print(f"[Tunnel Warning] Failed to clean duplicate SSH tunnels: {e}")

def update_env_file(url):
    env_path = os.path.join(backend_src, ".env")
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

async def check_tunnel_health(tunnel_url: str, proc: asyncio.subprocess.Process):
    """Periodically ping the tunnel URL to ensure it's alive. If it returns 503 or times out, terminate the ssh process."""
    import urllib.request
    import urllib.error
    
    consecutive_errors = 0
    while proc.returncode is None:
        await asyncio.sleep(30)
        try:
            req = urllib.request.Request(tunnel_url, method="HEAD")
            with urllib.request.urlopen(req, timeout=5) as response:
                if response.status == 200:
                    consecutive_errors = 0
                else:
                    consecutive_errors += 1
        except urllib.error.HTTPError as e:
            if e.code == 503:
                print(f"[HealthCheck] Tunnel returned 503 Service Unavailable.")
                consecutive_errors += 3 # Fast fail on 503
            else:
                consecutive_errors += 1
        except Exception as e:
            print(f"[HealthCheck] Tunnel health check failed: {e}")
            consecutive_errors += 1
            
        if consecutive_errors >= 3:
            print("[HealthCheck] Tunnel seems dead! Terminating SSH process to force restart...")
            proc.terminate()
            break

async def run_tunnel():
    cmd = [
        "ssh",
        "-o", "StrictHostKeyChecking=no",
        "-o", "ServerAliveInterval=15",
        "-o", "ServerAliveCountMax=3",
        "-R", "80:localhost:5173",
        "serveo.net"
    ]
    
    print("[Tunnel] Starting SSH tunnel to serveo.net...")
    proc = await asyncio.create_subprocess_exec(
        *cmd,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.STDOUT
    )
    
    tunnel_url = None
    
    async def drain_stdout():
        nonlocal tunnel_url
        while True:
            line = await proc.stdout.readline()
            if not line:
                break
            line_str = line.decode('utf-8', errors='ignore').strip()
            print(f"[Tunnel Stdout] {line_str}")
            sys.stdout.flush()
            
            if not tunnel_url:
                # Look for the serveousercontent.com tunneled url
                match = re.search(r"https://[a-zA-Z0-9-.]+\.serveousercontent\.com", line_str)
                if match:
                    tunnel_url = match.group(0)
                    print(f"[Tunnel] Active tunnel URL found: {tunnel_url}")
                    sys.stdout.flush()
                    
    asyncio.create_task(drain_stdout())
    
    for _ in range(60):
        if tunnel_url or proc.returncode is not None:
            break
        await asyncio.sleep(0.5)
        
    if not tunnel_url:
        print("[Tunnel Error] Could not find tunnel URL in stdout.")
        sys.stdout.flush()
        proc.terminate()
        return None
        
    # Start health checker
    asyncio.create_task(check_tunnel_health(tunnel_url, proc))
    
    return proc, tunnel_url

async def run_bot_and_tunnel():
    kill_other_bot_processes()
    
    while True:
        kill_other_ssh_tunnels()
        tunnel_proc = None
        try:
            res = await run_tunnel()
            if res:
                tunnel_proc, url = res
                if update_env_file(url):
                    restart_docker_web()
            else:
                print("[Warning] Tunnel could not be started. Waiting before retry...")
                await asyncio.sleep(10)
                continue
        except Exception as e:
            print(f"[Error] Failed to set up tunnel: {e}")
            await asyncio.sleep(10)
            continue

        from app.telegram.bot import main as bot_main
        from aiogram import Bot
        
        # Start bot in a background task so we can monitor the tunnel
        bot_task = asyncio.create_task(bot_main())
        
        # Wait until the tunnel process dies
        await tunnel_proc.wait()
        print("[Tunnel] SSH process exited! Restarting tunnel and bot...")
        
        # Cancel the bot task
        bot_task.cancel()
        try:
            await bot_task
        except asyncio.CancelledError:
            pass

def restart_docker_web():
    backend_dir = os.path.abspath(os.path.join(backend_src, ".."))
    print("[Docker] Restarting web service...")
    try:
        subprocess.run(["docker", "compose", "restart", "web"], cwd=backend_dir, check=True)
        print("[Docker] Web service restarted successfully.")
    except Exception as e:
        print(f"[Docker] Error restarting web service: {e}")

if __name__ == "__main__":
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
    )
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(line_buffering=True)
    
    try:
        asyncio.run(run_bot_and_tunnel())
    except KeyboardInterrupt:
        print("Bot stopped by user.")
