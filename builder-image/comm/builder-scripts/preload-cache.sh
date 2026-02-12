#!/bin/bash

set -euo pipefail

gcs() {
    git clone --depth=1 --no-tags --recurse-submodules --shallow-submodules "$@"
}

echo "########################################"
echo "[INFO] Downloading ComfyUI & Nodes..."
echo "########################################"

mkdir -p /default-comfyui-bundle
cd /default-comfyui-bundle
git clone 'https://github.com/comfyanonymous/ComfyUI.git'
cd /default-comfyui-bundle/ComfyUI
# Using stable version (has a release tag)
git reset --hard "$(git tag | grep -e '^v' | sort -V | tail -1)"

cd /default-comfyui-bundle/ComfyUI/custom_nodes
gcs https://github.com/Comfy-Org/ComfyUI-Manager.git
gcs https://gitee.com/metastone-project/comfyui-generate-api.git

# Force ComfyUI-Manager to use PIP instead of UV
mkdir -p /default-comfyui-bundle/ComfyUI/user/default/ComfyUI-Manager

cat <<EOF > /default-comfyui-bundle/ComfyUI/user/default/ComfyUI-Manager/config.ini
[default]
use_uv = False
EOF

echo "########################################"
echo "[INFO] Downloading Models..."
echo "########################################"

# VAE Models
cd /default-comfyui-bundle/ComfyUI/models/vae

download_file() {
    local url="$1"
    local filename=$(basename "$url")
    local max_retries=5
    local retry=1
    
    while [ $retry -le $max_retries ]; do
        if aria2c --max-tries=3 --timeout=60 --connect-timeout=30 --retry-wait=5 "$url"; then
            return 0
        fi
        echo "[WARN] Download failed (attempt ${retry}/${max_retries}), retrying..."
        sleep $((retry * 5))
        retry=$((retry + 1))
    done
    
    echo "[WARN] aria2c failed, trying wget as fallback..."
    if wget --timeout=60 --tries=3 "$url"; then
        return 0
    fi
    
    echo "[ERROR] Failed to download $filename after all attempts"
    return 1
}

# download from github
# download_file 'https://github.com/madebyollin/taesd/raw/refs/heads/main/taesdxl_decoder.pth'
# download_file 'https://github.com/madebyollin/taesd/raw/refs/heads/main/taesd_decoder.pth'
# download_file 'https://github.com/madebyollin/taesd/raw/refs/heads/main/taesd3_decoder.pth'
# download_file 'https://github.com/madebyollin/taesd/raw/refs/heads/main/taef1_decoder.pth'

# download from gitee
download_file 'https://gitee.com/zheng_zhq/taesd/raw/main/taesdxl_decoder.pth'
download_file 'https://gitee.com/zheng_zhq/taesd/raw/main/taesd_decoder.pth'
download_file 'https://gitee.com/zheng_zhq/taesd/raw/main/taesd3_decoder.pth'
download_file 'https://gitee.com/zheng_zhq/taesd/raw/main/taef1_decoder.pth'
