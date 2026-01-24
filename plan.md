# Plan: Sidecar Proxy to Route HackerTyper Traffic Through 5G Network

## Overview

Deploy a proxy container that shares the UE's network namespace. This proxy will listen on port 3000 and forward all traffic to the hackertyper server (192.168.72.166:3000) through the UE's 5G interface, ensuring PC1 traffic flows through the full 5G network path.

## Problem Statement

Currently, the hackertyper-server container has direct port mapping `0.0.0.0:3000->3000/tcp`, allowing PC1 (192.168.10.x) to connect directly to PC2 (192.168.10.182:3000), **bypassing the 5G network entirely**.

The goal is to ensure traffic flows: **PC1 → PC2 → UE → gNB → Core → ext-dn → Server**

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│ PC1 (192.168.10.x)                                               │
└─────────────────────┬───────────────────────────────────────────┘
                      │ Connect to 192.168.10.182:3000
                      ▼
┌─────────────────────────────────────────────────────────────────┐
│ PC2 Host (192.168.10.182)                                        │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │  ue-proxy (port 3000 mapped to host)                      │  │
│  │  Network: container:Flex-Space-UE (shares UE stack)       │  │
│  │  - haproxy forwards 12.1.1.x:3000 → 192.168.72.166:3000  │  │
│  └────────────────────────────────────────────────────────────┘  │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │  Flex-Space-UE                                             │  │
│  │  - eth0: 192.168.71.150 (public_net)                      │  │
│  │  - oaitun_ue1: 12.1.1.2 (5G interface) ← proxy uses this  │  │
│  └────────────────────────────────────────────────────────────┘  │
└─────────────────────┬───────────────────────────────────────────┘
                      │
                      │ 12.1.1.2:3000 (through 5G)
                      ▼
┌─────────────────────────────────────────────────────────────────┐
│ 5G Network (gNB → AMF → SMF → UPF → ext-dn)                      │
└─────────────────────┬───────────────────────────────────────────┘
                      │ 192.168.72.166:3000
                      ▼
┌─────────────────────────────────────────────────────────────────┐
│ hackertyper-server (192.168.72.166 on traffic_net)              │
│  - No host port mapping                                          │
└─────────────────────────────────────────────────────────────────┘
```

## Steps to Implement

### Step 1: Create Proxy Configuration File

**File**: `/home/cls/demo-flex/demo-v1/flex-platform-server/configs/compose/docker-compose.ue-proxy.yaml`

```yaml
name: flex-ue-proxy

services:
  ue-proxy:
    image: haproxy:2.8-alpine
    container_name: flex-space-ue-proxy
    network_mode: service:Flex-Space-UE  # Share UE's network namespace
    depends_on:
      - Flex-Space-UE
    volumes:
      - ./haproxy.cfg:/usr/local/etc/haproxy/haproxy.cfg:ro
    ports:
      - "3000:3000"  # Map to PC2 host for PC1 access
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "nc", "-z", "localhost", "3000"]
      interval: 10s
      timeout: 5s
      retries: 3
```

### Step 2: Create HAProxy Configuration

**File**: `/home/cls/demo-flex/demo-v1/flex-platform-server/configs/compose/haproxy.cfg`

```haproxy
global
    log stdout local0
    daemon

defaults
    log global
    mode tcp
    timeout connect 5000
    timeout client 50000
    timeout server 50000

frontend hackertyper-in
    bind *:3000
    default_backend hackertyper-servers

backend hackertyper-servers
    server hackertyper 192.168.72.166:3000 check
    # Traffic will route through UE's 5G interface (12.1.1.2)
```

### Step 3: Remove Port Mapping from hackertyper-server

**Modify**: `/home/cls/new_ROB/evolved_hacker/server/docker-compose.hackertyper.yaml`

Remove the `ports` section to prevent direct access:

```yaml
name: flex-hackertyper

services:
  hackertyper-server:
    image: reg.lasting.space/flex/hackertyper-server:latest
    container_name: rfsim5g-hackertyper-server
    networks:
      traffic_net:
        ipv4_address: 192.168.72.166
    # REMOVE: ports:
    #   - "3000:3000"  # Direct access - removed
    healthcheck:
      test: /bin/sh -c "wget --no-verbose --tries=1 --spider http://localhost:3000/api/ping"
      interval: 10s
      timeout: 5s
      retries: 5
      start_period: 30s
      start_interval: 2s
    stop_grace_period: 2s
    restart: unless-stopped

networks:
  traffic_net:
    driver: bridge
    name: rfsim5g-oai-traffic-net
    external: true
    ipam:
      config:
        - subnet: 192.168.72.128/26
    driver_opts:
      com.docker.network.bridge.name: "rfsim5g-traffic"
```

### Step 4: Deploy the Changes

```bash
# 1. Create HAProxy config file
cat > /home/cls/demo-flex/demo-v1/flex-platform-server/configs/compose/haproxy.cfg << 'EOF'
global
    log stdout local0
    daemon

defaults
    log global
    mode tcp
    timeout connect 5000
    timeout client 50000
    timeout server 50000

frontend hackertyper-in
    bind *:3000
    default_backend hackertyper-servers

backend hackertyper-servers
    server hackertyper 192.168.72.166:3000 check
EOF

# 2. Recreate hackertyper-server without port mapping
cd /home/cls/demo-flex/demo-v1/flex-platform-server/configs/compose
docker-compose -f docker-compose.hackertyper.yaml down
docker-compose -f docker-compose.hackertyper.yaml up -d

# 3. Deploy UE proxy
docker-compose -f docker-compose.ue-proxy.yaml up -d

# 4. Verify containers
docker ps | grep -E "(ue-proxy|hackertyper|Flex-Space-UE)"

# 5. Test from PC2 host
curl http://localhost:3000/api/ping

# 6. Check proxy logs
docker logs flex-space-ue-proxy
```

## Step 5: Verify Traffic Flow

```bash
# From PC2 host, test connection
curl http://localhost:3000/api/ping
# Expected: {"msg":"pong","from":"12.1.1.2"} (shows UE's IP)

# Check proxy connections
docker exec flex-space-ue-proxy netstat -tlnp
# Should show haproxy listening on 0.0.0.0:3000

# Monitor 5G traffic flow
docker exec rfsim5g-oai-ext-dn tcpdump -i eth0 port 3000 -n

# From PC1, test connection
# Open browser on PC1: http://192.168.10.182:3000
```

## Expected Behavior After Implementation

1. **PC1 connects** to `http://192.168.10.182:3000`
2. **PC2 forwards** to `flex-space-ue-proxy` container (port 3000)
3. **Proxy shares UE network** - uses UE's 5G interface `oaitun_ue1` (12.1.1.2)
4. **Traffic routes**: UE (12.1.1.2) → gNB → AMF → SMF → UPF → ext-dn → Server (192.168.72.166)
5. **Server response**: Returns through same path

## Verification Checklist

- [ ] `flex-space-ue-proxy` container is running and healthy
- [ ] `rfsim5g-hackertyper-server` has NO port mappings (check `docker ps`)
- [ ] Port 3000 on PC2 is ONLY exposed by `flex-space-ue-proxy`
- [ ] PC1 can connect to `http://192.168.10.182:3000`
- [ ] Server logs show connections from UE IP (12.1.1.2), not PC1's IP
- [ ] Traffic can be captured on UPF/ext-dn showing it flows through 5G

## Troubleshooting

### If proxy fails to start

```bash
docker logs flex-space-ue-proxy
# Check if Flex-Space-UE is running first
docker ps | grep Flex-Space-UE
```

### If PC1 cannot connect

```bash
# Check if port is listening on PC2
netstat -tlnp | grep 3000

# Test from PC2 host
curl -v http://localhost:3000/api/ping

# Check firewall rules
sudo iptables -L -n -v | grep 3000
```

### If traffic doesn't go through 5G

```bash
# Check UE routing
docker exec Flex-Space-UE ip route get 192.168.72.166

# Check proxy network namespace
docker inspect flex-space-ue-proxy --format='{{.HostConfig.NetworkMode}}'
# Should show: service:Flex-Space-UE

# Capture packets on ext-dn
docker exec rfsim5g-oai-ext-dn tcpdump -i eth0 port 3000 -n
```

## File Summary

### Files to Create
- `/home/cls/demo-flex/demo-v1/flex-platform-server/configs/compose/docker-compose.ue-proxy.yaml` - New
- `/home/cls/demo-flex/demo-v1/flex-platform-server/configs/compose/haproxy.cfg` - New
  
### Files to Modify
- `/home/cls/new_ROB/evolved_hacker/server/docker-compose.hackertyper.yaml` - Remove `ports` section

## Benefits of This Approach

1. **Clean separation** - Proxy runs in separate container, no need to modify UE image
2. **Network sharing** - Uses `network_mode: service:` directive to inherit UE's network stack
3. **All traffic routes through 5G** - Proxy uses UE's oaitun_ue1 interface (12.1.1.2) for all traffic
4. **Easy to debug** - Separate proxy container with logs
5. **Reversible** - Can quickly remove proxy and restore port mapping if needed

## Network Configuration Reference

- **traffic_net**: `192.168.72.128/26`
- **public_net**: `192.168.71.128/26`
- **ext-dn IP**: `192.168.72.135` (on traffic_net)
- **UPF IP**: `192.168.72.134` (on traffic_net)
- **hackertyper Server IP**: `192.168.72.166` (on traffic_net)
- **UE IP on public_net**: `192.168.71.150`
- **UE IP on 5G interface**: `12.1.1.2` (oaitun_ue1)

## Current Network Status

### Working Components
- UE (Flex-Space-UE) has 5G interface `oaitun_ue1` with IP `12.1.1.2`
- UE routes traffic to server (192.168.72.166) via its 5G interface: `192.168.72.166 via 12.1.1.0 dev oaitun_ue1`
- Traffic from UE → gNB → Core → ext-dn → Server works correctly
- ext-dn has MASQUERADE rule for NAT
- UPF routes 12.1.1.0/24 traffic properly

### Issues to Fix
- hackertyper-server has direct port mapping to host, bypassing 5G
- PC1 connects directly to PC2's LAN IP, missing 5G network entirely

## Implementation Date

Plan created: 2026-01-24
