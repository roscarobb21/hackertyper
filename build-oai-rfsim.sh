#!/bin/bash
set -e

OAI_DIR="openairinterface5g"
OAI_REPO="https://gitlab.eurecom.fr/oai/openairinterface5g.git"
OAI_TAG="${1:-develop}"

GNB_IMAGE="oai-gnb"
NRUE_IMAGE="oai-nr-ue"
TAG="local"

# Clone if not present
if [ ! -d "$OAI_DIR" ]; then
    echo "==> Cloning OpenAirInterface5G (branch: $OAI_TAG)..."
    git clone "$OAI_REPO" "$OAI_DIR"
    cd "$OAI_DIR"
    git checkout "$OAI_TAG"
    cd ..
else
    echo "==> $OAI_DIR already exists, skipping clone."
fi

cd "$OAI_DIR"

# Stage 1: Build ran-base
echo "==> Building ran-base..."
docker build --target ran-base \
    -f docker/Dockerfile.base.ubuntu \
    -t ran-base:latest .

# Stage 2: Build ran-build
echo "==> Building ran-build (this will take a while)..."
docker build --target ran-build \
    -f docker/Dockerfile.build.ubuntu \
    -t ran-build:latest .

# Stage 3: Build gNB and nrUE in parallel
echo "==> Building $GNB_IMAGE:$TAG and $NRUE_IMAGE:$TAG..."
docker build --target oai-gnb \
    -f docker/Dockerfile.gNB.ubuntu \
    -t "$GNB_IMAGE:$TAG" . &
GNB_PID=$!

docker build --target oai-nr-ue \
    -f docker/Dockerfile.nrUE.ubuntu \
    -t "$NRUE_IMAGE:$TAG" . &
NRUE_PID=$!

wait $GNB_PID
echo "==> $GNB_IMAGE:$TAG built successfully."
wait $NRUE_PID
echo "==> $NRUE_IMAGE:$TAG built successfully."

cd ..

echo ""
echo "==> Done. Run with:"
echo "    docker compose -f docker-compose.oai-rfsim.yaml up -d"
