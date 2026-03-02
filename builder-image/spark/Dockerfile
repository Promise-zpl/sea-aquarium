################################################################################
# Dockerfile for Spark GPU machines
################################################################################

FROM nvidia/cuda:13.1.1-cudnn-runtime-ubuntu24.04

ENV PIP_BREAK_SYSTEM_PACKAGES=1
ENV DEBIAN_FRONTEND=noninteractive
ENV PYTHONUNBUFFERED=1
ENV TORCH_INDEX_URL=https://download.pytorch.org/whl/cu130
ENV PIP_INDEX_URL=https://pypi.org/simple

RUN sed -i 's@//.*ubuntu.com@//mirrors.aliyun.com@g' /etc/apt/sources.list.d/ubuntu.sources
################################################################################
# System Dependencies - 合并安装减少层数
################################################################################
RUN apt-get update && apt-get install -y \
    python3.12 python3.12-dev python3-pip python3-wheel python3-setuptools \
    build-essential cmake git wget curl aria2 fuse \
    libgl1 libglib2.0-0 libsm6 libxext6 libxrender1 \
    && rm -rf /var/lib/apt/lists/* 

################################################################################
# Copy build scripts and constraints
################################################################################
COPY comm/builder-scripts/ /builder-scripts/


################################################################################
# Install Pak3 - Core ML dependencies
################################################################################
RUN --mount=type=cache,target=/root/.cache/pip \
    pip3 install --no-cache-dir \
        -r /builder-scripts/pak3.txt \
        --index-url ${TORCH_INDEX_URL} \
        --extra-index-url ${PIP_INDEX_URL}

################################################################################
# Install Pak5 - Extended dependencies
################################################################################
RUN --mount=type=cache,target=/root/.cache/pip \
    pip3 install --no-cache-dir \
        -r /builder-scripts/pak5.txt \
        --index-url ${TORCH_INDEX_URL} \
        --extra-index-url ${PIP_INDEX_URL}

################################################################################
# Install Pak7 - Git dependencies
# 设置环境变量加速CUDA扩展编译
################################################################################
ENV MAX_JOBS=4
ENV MAKEFLAGS="-j4"
RUN --mount=type=cache,target=/root/.cache/pip \
    pip3 install --no-cache-dir \
        -r /builder-scripts/pak7.txt \
        --index-url ${TORCH_INDEX_URL} \
        --extra-index-url ${PIP_INDEX_URL}

################################################################################
# Pre-download ComfyUI Bundle
################################################################################
WORKDIR /default-comfyui-bundle
RUN bash /builder-scripts/preload-cache.sh

################################################################################
# Install ComfyUI dependencies (skip torch/torchvision/torchaudio deps)
# torch already installed, use --no-deps to avoid version conflicts
################################################################################
RUN --mount=type=cache,target=/root/.cache/pip \
    pip3 install --no-cache-dir \
        -r '/default-comfyui-bundle/ComfyUI/requirements.txt' \
        -r '/default-comfyui-bundle/ComfyUI/custom_nodes/ComfyUI-Manager/requirements.txt' \
        -r '/default-comfyui-bundle/ComfyUI/custom_nodes/comfyui-generate-api/requirements.txt' \
        --index-url ${TORCH_INDEX_URL} \
        --extra-index-url ${PIP_INDEX_URL}

################################################################################
# 清理临时文件
################################################################################
RUN rm -rf /root/.cache /root/.local/share \
    && du -ah /root | sort -hr | tail -10

################################################################################
# 复制运行脚本
################################################################################
COPY comm/runner-scripts/ /runner-scripts/

USER root
VOLUME /root
WORKDIR /root
EXPOSE 8188
ENV CLI_ARGS=""
CMD ["bash", "/runner-scripts/entrypoint.sh"]
