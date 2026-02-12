################################################################################
# Dockerfile that builds 'yanwk/comfyui-boot:cu128-slim'
# A runtime environment for https://github.com/comfyanonymous/ComfyUI
# Using CUDA 12.8, Python 3.12
# The container will be running in root (easy for rootless deploy).
################################################################################

FROM cr.metax-tech.com/public-library/maca-pytorch:3.3.0.4-torch2.4-py310-ubuntu22.04-amd64

# 统一使用镜像内的 Conda Python（PATH 优先 /opt/conda/bin）
ENV PATH="/opt/conda/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"

RUN set -eu

ARG PIPSRC=pypi.tuna.tsinghua.edu.cn
ARG PIP_METAX_HOST=repos.metax-tech.com
ARG PIP_METAX_INDEX=https://${PIP_METAX_HOST}/r/maca-pypi/simple

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        python3-distutils python3-pip python3-dev build-essential cmake git aria2 wget curl \
        libgl1-mesa-glx libglib2.0-0 \
    && python3 -m pip config set global.index-url ${PIP_METAX_INDEX} \
    && python3 -m pip config set global.trusted-host ${PIP_METAX_HOST} \
    && python3 -m pip config set global.extra-index-url https://${PIPSRC}/simple \
    # 用自己的源把 pip 升级到新版本（避免旧 pip 的 AssertionError）
    && python3 -m pip install --upgrade "pip>=24.2" setuptools wheel \
    && rm -rf /var/lib/apt/lists/*

# Deps for ComfyUI & custom nodes
COPY comm/builder-scripts/.  /builder-scripts/
COPY metax/metax-requirements.txt /metax-requirements.txt

RUN --mount=type=cache,target=/root/.cache/pip \
    python3 -m pip install \
        -r /builder-scripts/pak3.txt \
        -c /metax-requirements.txt \
        -i ${PIP_METAX_INDEX} \
        --trusted-host ${PIP_METAX_HOST} \
        --extra-index-url https://${PIPSRC}/simple

RUN --mount=type=cache,target=/root/.cache/pip \
    python3 -m pip install \
        -r /builder-scripts/pak5.txt \
        -c /metax-requirements.txt \
        -i ${PIP_METAX_INDEX} \
        --trusted-host ${PIP_METAX_HOST} \
        --extra-index-url https://${PIPSRC}/simple

################################################################################
# Pre-download a ComfyUI bundle in the image

WORKDIR /default-comfyui-bundle

RUN bash /builder-scripts/preload-cache.sh

# Install deps (comfyui-frontend-package, etc) pair to the preloaded ComfyUI version
RUN --mount=type=cache,target=/root/.cache/pip \
    python3 -m pip install \
        -r '/default-comfyui-bundle/ComfyUI/requirements.txt' \
        -r '/default-comfyui-bundle/ComfyUI/custom_nodes/ComfyUI-Manager/requirements.txt' \
        -r '/default-comfyui-bundle/ComfyUI/custom_nodes/comfyui-generate-api/requirements.txt' \
        -i https://${PIPSRC}/simple \
    && python3 -m pip list
################################################################################

RUN du -ah /root \
    && rm -rfv /root/* \
    && rm -rfv /root/.[^.]* /root/.??*

COPY comm/runner-scripts/.  /runner-scripts/

USER root
VOLUME /root
WORKDIR /root
EXPOSE 8188
ENV CLI_ARGS=""
CMD ["bash","/runner-scripts/entrypoint.sh"]
