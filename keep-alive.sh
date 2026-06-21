#!/usr/bin/env bash
# Self-healing dev server: restart next dev whenever it dies.
# This loop itself is lightweight (just bash + curl) so it's less likely to be reaped.
cd /home/z/my-project
while true; do
  # Check if server is responding
  if ! curl -s -o /dev/null --max-time 3 http://localhost:3000/ 2>/dev/null; then
    # Server is down — clean up and restart
    pkill -f "next dev" 2>/dev/null
    pkill -f "next-server" 2>/dev/null
    sleep 1
    # Start next dev in the background of THIS loop (child of the watchdog)
    node /home/z/my-project/node_modules/.bin/next dev -p 3000 >> /home/z/my-project/dev.log 2>&1 &
    NEXT_PID=$!
    echo "[$(date)] Restarted next dev (PID $NEXT_PID)" >> /home/z/my-project/watchdog.log
    # Wait for it to be ready (up to 30s)
    for i in $(seq 1 30); do
      if curl -s -o /dev/null --max-time 2 http://localhost:3000/ 2>/dev/null; then
        echo "[$(date)] Server is UP" >> /home/z/my-project/watchdog.log
        break
      fi
      sleep 1
    done
  fi
  sleep 5  # check every 5 seconds
done
