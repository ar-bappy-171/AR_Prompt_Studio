#!/usr/bin/env bash
# Watchdog: ensure next dev server is running on port 3000
cd /home/z/my-project
if curl -s -o /dev/null --max-time 3 http://localhost:3000/; then
  # Server is up, nothing to do
  exit 0
fi
# Server is down — restart it
pkill -f "next dev" 2>/dev/null
pkill -f "next-server" 2>/dev/null
sleep 1
rm -f /home/z/my-project/dev.log
nohup setsid node /home/z/my-project/node_modules/.bin/next dev -p 3000 >> /home/z/my-project/dev.log 2>&1 < /dev/null &
disown
exit 0
