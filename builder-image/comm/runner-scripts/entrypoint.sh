#!/bin/bash

set -e

echo "########################################"

# Run user's set-proxy script
cd /root
if [ ! -f "/root/user-scripts/set-proxy.sh" ] ; then
    mkdir -p /root/user-scripts
    cp /runner-scripts/set-proxy.sh.example /root/user-scripts/set-proxy.sh
else
    echo "[INFO] Running set-proxy script..."

    chmod +x /root/user-scripts/set-proxy.sh
    source /root/user-scripts/set-proxy.sh
fi ;

# Copy ComfyUI from cache to workdir if it doesn't exist
cd /root
if [ ! -f "/root/ComfyUI/main.py" ] ; then
    mkdir -p /root/ComfyUI
    # 'cp --archive': all file timestamps and permissions will be preserved
    # Since we already check if ComfyUI exists, we can safely copy without --update
    if cp --archive "/default-comfyui-bundle/ComfyUI/." "/root/ComfyUI/" ; then
        echo "[INFO] Setting up ComfyUI..."
        echo "[INFO] Using image-bundled ComfyUI (copied to workdir)."
    else
        echo "[ERROR] Failed to copy ComfyUI bundle to '/root/ComfyUI'" >&2
        exit 1
    fi
else
    echo "[INFO] Using existing ComfyUI in user storage..."
fi

# If image has comfyui-generate-api/workflows, use it from image
if [ -d "/default-comfyui-bundle/ComfyUI/custom_nodes/comfyui-generate-api" ] ; then
    if [ -d "/default-comfyui-bundle/ComfyUI/custom_nodes/comfyui-generate-api/workflows" ] ; then
        mkdir -p "/root/ComfyUI/custom_nodes/comfyui-generate-api"
        if cp --archive "/default-comfyui-bundle/ComfyUI/custom_nodes/comfyui-generate-api/workflows" "/root/ComfyUI/custom_nodes/comfyui-generate-api/" ; then
            echo "[INFO] Using image-bundled comfyui-generate-api/workflows..."
        else
            echo "[WARNING] Failed to copy workflows from image bundle" >&2
        fi
    fi
fi

# Run user's pre-start script
cd /root
if [ ! -f "/root/user-scripts/pre-start.sh" ] ; then
    mkdir -p /root/user-scripts
    cp /runner-scripts/pre-start.sh.example /root/user-scripts/pre-start.sh
else
    echo "[INFO] Running pre-start script..."

    chmod +x /root/user-scripts/pre-start.sh
    source /root/user-scripts/pre-start.sh
fi ;

# Copy download-models script and models.txt (user can run manually)
cd /root
if [ ! -f "/root/user-scripts/download-models.sh" ] ; then
    mkdir -p /root/user-scripts
    cp /runner-scripts/download-models.sh /root/user-scripts/download-models.sh
    chmod +x /root/user-scripts/download-models.sh
    echo "[INFO] Copied download-models.sh to user-scripts (run manually if needed)..."
fi ;

if [ ! -f "/root/user-scripts/models.txt" ] ; then
    mkdir -p /root/user-scripts
    cp /runner-scripts/models.txt /root/user-scripts/models.txt
    echo "[INFO] Copied models.txt to user-scripts (edit as needed)..."
fi ;

echo "[INFO] Starting ComfyUI..."
echo "########################################"

# Let .pyc files be stored in one place
export PYTHONPYCACHEPREFIX="/root/.cache/pycache"
# Let PIP install packages to /root/.local
export PIP_USER=true
# Add above to PATH
export PATH="${PATH}:/root/.local/bin"
# Suppress [WARNING: Running pip as the 'root' user]
export PIP_ROOT_USER_ACTION=ignore

cd /root

python3 ./ComfyUI/main.py --listen --port 8188 ${CLI_ARGS}
