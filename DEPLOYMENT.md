# Deployment Guide

## Overview

This setup routes HackerTyper traffic through the 5G network by:
1. Recreating the Flex-Space-UE container with port 3000 exposed
2. Running a proxy container that shares the UE's network namespace
3. Running hackertyper-server without host port mapping

## Traffic Flow

```
PC1 (192.168.10.x)
    ↓
PC2 (192.168.10.182):3000
    ↓
flex-space-ue-proxy (shares UE network)
    ↓
UE's 5G interface (12.1.1.2 via oaitun_ue1)
    ↓
5G Network (gNB → AMF → SMF → UPF → ext-dn)
    ↓
hackertyper-server (192.168.72.166:3000)
```

## Files Modified/Created

### Modified
- `/home/cls/demo-flex/demo-v1/flex-platform-server/configs/compose/templates/docker-compose.ue.yaml` - Added port 3000 mapping
- `/home/cls/new_ROB/evolved_hacker/server/docker-compose.hackertyper.yaml` - Removed port mapping

### Created
- `/home/cls/new_ROB/evolved_hacker/docker-compose.ue-proxy.yaml` - HAProxy sidecar
- `/home/cls/new_ROB/evolved_hacker/haproxy.cfg` - HAProxy configuration

## Deployment Steps

### Step 1: Recreate Flex-Space-UE with Port 3000 Exposed

The UE container must be recreated using the updated template. This is done through the flex platform deployment system.

```bash
# Go to flex platform server
cd /home/cls/demo-flex/demo-v1/flex-platform-server

# Recreate UE (this uses the updated template with port 3000)
# Note: You'll need to use the appropriate deployment command for your system
```

After recreation, verify:
```bash
docker ps | grep Flex-Space-UE
# Should show port mapping: 0.0.0.0:3000->3000/tcp
```

### Step 2: Update hackertyper-server

```bash
cd /home/cls/new_ROB/evolved_hacker

# Recreate hackertyper-server without port mapping
docker compose -f server/docker-compose.hackertyper.yaml up -d --force-recreate
```

Verify:
```bash
docker ps | grep hackertyper-server
# Should show: 3000/tcp (no host mapping)
```

### Step 3: Deploy UE Proxy

```bash
cd /home/cls/new_ROB/evolved_hacker

# Start the proxy (requires Flex-Space-UE to be running)
docker compose -f docker-compose.ue-proxy.yaml up -d
```

Verify:
```bash
docker ps | grep ue-proxy
# Should show container is running
```

## Verification

### Check Container Status
```bash
docker ps | grep -E "(Flex-Space-UE|hackertyper|ue-proxy)"
```

Expected output:
```
67fa1cf1e0c1   ...   ...   Up 2 minutes   0.0.0.0:3000->3000/tcp   Flex-Space-UE
...             ...   ...   Up 1 minute    3000/tcp                 rfsim5g-hackertyper-server
...             ...   ...   Up 1 minute                                    flex-space-ue-proxy
```

### Test Connection from PC2 Host
```bash
curl http://localhost:3000/api/ping
# Expected: {"msg":"pong","from":"12.1.1.2"} (UE's IP)
```

### Test 5G Traffic Flow
```bash
# Monitor traffic on ext-dn
docker exec rfsim5g-oai-ext-dn tcpdump -i eth0 port 3000 -n

# From another terminal, test connection:
curl http://localhost:3000/api/ping
```

You should see packets flowing through ext-dn with source IP 12.1.1.2 (UE's 5G interface).

### Check Proxy Logs
```bash
docker logs flex-space-ue-proxy
```

### Test from PC1
From PC1 (192.168.10.x), open browser to:
```
http://192.168.10.182:3000
```

## Troubleshooting

### UE Proxy Won't Start
```bash
# Check if Flex-Space-UE is running
docker ps | grep Flex-Space-UE

# Check proxy logs
docker logs flex-space-ue-proxy

# Verify network mode
docker inspect flex-space-ue-proxy --format='{{.HostConfig.NetworkMode}}'
# Should output: container:Flex-Space-UE
```

### Port 3000 Already in Use
```bash
# Check what's using port 3000
sudo lsof -i :3000

# Or with netstat
sudo netstat -tlnp | grep 3000
```

### Traffic Not Going Through 5G
```bash
# Check UE routing table
docker exec Flex-Space-UE ip route get 192.168.72.166
# Should route via oaitun_ue1

# Check 5G interface
docker exec Flex-Space-UE ip addr show oaitun_ue1
# Should show 12.1.1.2

# Check HAProxy is forwarding
docker logs flex-space-ue-proxy -f
```

### hackertyper-server Unreachable
```bash
# Check server is running
docker ps | grep hackertyper-server

# Check server logs
docker logs rfsim5g-hackertyper-server

# Test from inside UE
docker exec Flex-Space-UE curl http://192.168.72.166:3000/api/ping
```

## Cleanup

To remove the proxy and revert changes:

```bash
# Stop proxy
docker compose -f docker-compose.ue-proxy.yaml down

# Restore hackertyper-server port mapping (edit server/docker-compose.hackertyper.yaml)
# Add back: ports: - "3000:3000"
docker compose -f server/docker-compose.hackertyper.yaml up -d --force-recreate
```

To restore UE (remove port 3000):
```bash
# Edit /home/cls/demo-flex/demo-v1/flex-platform-server/configs/compose/templates/docker-compose.ue.yaml
# Remove the ports section
# Then redeploy UE
```

## Architecture Notes

- **Flex-Space-UE**: Runs OAI NR UE software with 5G interface `oaitun_ue1` (IP: 12.1.1.2)
- **flex-space-ue-proxy**: HAProxy sidecar that shares UE's network namespace and forwards traffic
- **hackertyper-server**: Server on traffic_net (IP: 192.168.72.166) without host port mapping
- **Traffic flows**: PC1 → UE (host port) → Proxy → UE 5G interface → 5G Network → Server
