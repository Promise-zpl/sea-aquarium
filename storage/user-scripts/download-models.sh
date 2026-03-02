#!/bin/bash

################################################################################
# 通用模型下载脚本
# - 读取 models.txt 中的模型 URL 列表
# - 支持从 ModelScope 与 HuggingFace 下载
# - 自动根据 split_files/<subdir>/ 目录映射到 /root/ComfyUI/models/
################################################################################

# 不中断整体流程，逐条统计成功/失败
set -uo pipefail

# -----------------------------------------------------------------------------#
# 配置
# -----------------------------------------------------------------------------#
SCRIPT_DIR="$(cd -- "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEFAULT_CONFIG_FILE="${SCRIPT_DIR}/models.txt"
CONFIG_FILE="${1:-${DEFAULT_CONFIG_FILE}}"
BASE_DIR="/root/ComfyUI/models"

TEMP_DIR="/tmp/models-batch-download"

# 可选：自定义 HuggingFace 镜像；若外部已设置 HF_ENDPOINT，则直接沿用
HF_ENDPOINT="${HF_ENDPOINT:-}"
export HF_ENDPOINT

# -----------------------------------------------------------------------------#
# 工具函数
# -----------------------------------------------------------------------------#
log() { echo "[INFO] $*"; }
warn() { echo "[WARN] $*" >&2; }
err() { echo "[ERROR] $*" >&2; }

# 将 blob 链接转换为可直接下载的 resolve 链接
normalize_url() {
    local url="$1"

    # HuggingFace: blob/{branch}/ → resolve/{branch}/
    if [[ "$url" == *"huggingface.co"*"/blob/"* ]]; then
        echo "${url/\/blob\//\/resolve\/}"
        return 0
    fi

    # ModelScope: blob/{branch}/ → resolve/{branch}/
    if [[ "$url" == *"modelscope.cn"*"/blob/"* ]]; then
        echo "${url/\/blob\//\/resolve\/}"
        return 0
    fi

    echo "$url"
}

# 从 HuggingFace URL 解析 repo 与相对路径
parse_hf_repo_and_path() {
    local url="$1"
    local repo rel_path
    repo="$(echo "$url" | sed -n 's|.*huggingface\.co/||p' | cut -d/ -f1-2)"
    rel_path="$(echo "$url" | sed -n 's|.*huggingface\.co/[^/]*/[^/]*/[^/]*/||p')"
    # 清理分支前缀，避免出现 main/xxx 或 refs/heads/main/xxx
    rel_path="${rel_path#main/}"
    rel_path="${rel_path#refs/heads/main/}"
    if [[ -z "$repo" || -z "$rel_path" ]]; then
        return 1
    fi
    echo "${repo}|${rel_path}"
}

# 从 ModelScope URL 解析 repo 与相对路径
parse_ms_repo_and_path() {
    local url="$1"
    local repo rel_path
    repo="$(echo "$url" | sed -n 's|.*modelscope\.cn/models/||p' | cut -d/ -f1-2)"
    rel_path="$(echo "$url" | sed -n 's|.*modelscope\.cn/models/[^/]*/[^/]*/[^/]*/||p')"
    # 清理分支前缀，避免出现 master/xxx 或 refs/heads/master/xxx
    rel_path="${rel_path#master/}"
    rel_path="${rel_path#refs/heads/master/}"
    if [[ -z "$repo" || -z "$rel_path" ]]; then
        return 1
    fi
    echo "${repo}|${rel_path}"
}

# 解析 URL 获取目标文件路径：直接映射 split_files/<subdir>/rest → BASE_DIR/<subdir>/rest
get_target_path() {
    local url="$1"
    local path_after_split

    path_after_split="$(echo "$url" | sed -n 's|.*split_files/||p')"
    if [[ -z "$path_after_split" ]]; then
        echo ""
        return 1
    fi

    local subdir="${path_after_split%%/*}"
    local rest="${path_after_split#*/}"
    echo "${BASE_DIR}/${subdir}/${rest}"
}

# 使用 aria2c 或 wget 下载文件
download_file() {
    local url="$1"
    local target_file="$2"
    local max_retries=5
    local retry=1

    local filename
    filename="$(basename "$target_file")"
    local target_dir
    target_dir="$(dirname "$target_file")"
    local tmp_file
    tmp_file="${target_dir}/${filename}.part"
    mkdir -p "$target_dir"

    log "正在下载: ${filename}"

    # 优先 aria2c（显式开启断点续传）
    if command -v aria2c >/dev/null 2>&1; then
        while [[ $retry -le $max_retries ]]; do
            if aria2c --max-tries=3 --timeout=120 --connect-timeout=60 --retry-wait=5 \
                --max-connection-per-server=4 --split=4 --min-split-size=1M \
                --continue=true --auto-file-renaming=false \
                -d "$target_dir" -o "$(basename "$tmp_file")" "$url" 2>&1; then
                # 仅在下载成功后，将临时文件原子重命名为目标文件
                if [[ -f "$tmp_file" ]]; then
                    mv "$tmp_file" "$target_file"
                fi
                log "下载成功: ${filename}"
                return 0
            fi
            warn "下载失败 (尝试 ${retry}/${max_retries}), 重试中..."
            sleep $((retry * 5))
            retry=$((retry + 1))
        done
    fi

    # 备用 wget
    warn "aria2c 不可用或失败，尝试使用 wget..."
    retry=1
    while [[ $retry -le $max_retries ]]; do
        if wget --timeout=120 --tries=3 --continue -O "$tmp_file" "$url" 2>&1; then
            # 仅在下载成功后，将临时文件原子重命名为目标文件
            if [[ -f "$tmp_file" ]]; then
                mv "$tmp_file" "$target_file"
            fi
            log "下载成功: ${filename}"
            return 0
        fi
        warn "下载失败 (尝试 ${retry}/${max_retries}), 重试中..."
        sleep $((retry * 5))
        retry=$((retry + 1))
    done

    err "下载失败: ${filename}"
    return 1
}

# 使用 huggingface-cli 下载单个文件到目标路径
hf_cli_download_file() {
    local url="$1"
    local target_file="$2"

    local parsed
    if ! parsed="$(parse_hf_repo_and_path "$url")"; then
        return 1
    fi

    local repo="${parsed%%|*}"
    local rel_path="${parsed#*|}"

    # 使用可复用的临时目录，便于多次运行时复用已下载的部分数据
    local key
    key="$(echo -n "${repo}|${rel_path}" | sha1sum | awk '{print $1}')"
    local tmp_dir="${TEMP_DIR}/hf-${key}"
    mkdir -p "$tmp_dir"

    # 使用 hf download，可兼容 HF_ENDPOINT/HF_TOKEN
    # 说明：部分 hf 版本不支持 --resume-download 参数，这里不显式加该参数，
    #       断点续传主要依赖 hf 自身的缓存机制以及我们复用的 tmp_dir。
    if command -v hf >/dev/null 2>&1; then
        log "hf download: ${repo} -> ${rel_path}"
        if hf download "$repo" \
            --include "$rel_path" \
            --local-dir "$tmp_dir" 2>&1; then
            local downloaded="${tmp_dir}/${rel_path}"
            if [[ -f "$downloaded" ]]; then
                mkdir -p "$(dirname "$target_file")"
                mv "$downloaded" "$target_file"
                return 0
            fi
        fi
    fi
    return 1
}

# 使用 modelscope 下载单个文件到目标路径
ms_cli_download_file() {
    local url="$1"
    local target_file="$2"

    command -v modelscope >/dev/null 2>&1 || return 1

    local parsed
    if ! parsed="$(parse_ms_repo_and_path "$url")"; then
        return 1
    fi

    local repo="${parsed%%|*}"
    local rel_path="${parsed#*|}"

    # 使用可复用的临时目录，便于多次运行时复用已下载的部分数据
    local key
    key="$(echo -n "${repo}|${rel_path}" | sha1sum | awk '{print $1}')"
    local tmp_dir="${TEMP_DIR}/ms-${key}"
    mkdir -p "$tmp_dir"

    log "modelscope 下载: ${repo} -> ${rel_path}"
    if modelscope download --model "$repo" "$rel_path" --local_dir "$tmp_dir" 2>&1; then
        local downloaded="${tmp_dir}/${rel_path}"
        if [[ -f "$downloaded" ]]; then
            mkdir -p "$(dirname "$target_file")"
            mv "$downloaded" "$target_file"
            return 0
        fi
    fi

    return 1
}

# -----------------------------------------------------------------------------#
# 主流程
# -----------------------------------------------------------------------------#
main() {
    if [[ ! -f "$CONFIG_FILE" ]]; then
        err "配置文件不存在: ${CONFIG_FILE}"
        exit 1
    fi

    mkdir -p "$BASE_DIR"
    mkdir -p "$TEMP_DIR"  # mktemp 需要父目录存在

    log "开始批量下载模型..."
    log "配置文件: ${CONFIG_FILE}"
    log "目标目录: ${BASE_DIR}"

    local success_count=0
    local fail_count=0

    while IFS= read -r raw_line || [[ -n "$raw_line" ]]; do
        local line="${raw_line#"${raw_line%%[![:space:]]*}"}"   # ltrim
        line="${line%"${line##*[![:space:]]}"}"                # rtrim

        # 跳过空行与注释
        [[ -z "$line" || "${line:0:1}" == "#" ]] && continue

        # 支持扩展语法：
        # URL|relative_target_path
        # 例如：
        # https://huggingface.co/xxx/yyy/blob/main/file.safetensors|loras/file.safetensors
        # 若未指定，则保持原有 split_files 逻辑
        local url_part="$line"
        local manual_rel_target=""
        if [[ "$line" == *"|"* ]]; then
            url_part="${line%%|*}"
            manual_rel_target="${line#*|}"
            manual_rel_target="${manual_rel_target#"${manual_rel_target%%[![:space:]]*}"}"   # ltrim
            manual_rel_target="${manual_rel_target%"${manual_rel_target##*[![:space:]]}"}"  # rtrim
        fi

        local normalized_url
        normalized_url="$(normalize_url "$url_part")"

        # 从 URL 中推断文件名（保留原始文件名）
        local inferred_filename
        inferred_filename="$(basename "${normalized_url%%\?*}")"

        local target_path
        if [[ -n "$manual_rel_target" ]]; then
            # 若 manual_rel_target 看起来像目录（以 / 结尾或不含扩展名），则仅指定目录并保留原文件名
            if [[ "$manual_rel_target" == */ || "$manual_rel_target" != *.* ]]; then
                manual_rel_target="${manual_rel_target%/}"
                target_path="${BASE_DIR}/${manual_rel_target}/${inferred_filename}"
            else
                # 否则视为完整相对路径（包含文件名）
                target_path="${BASE_DIR}/${manual_rel_target}"
            fi
        else
            if ! target_path="$(get_target_path "$normalized_url")" || [[ -z "$target_path" ]]; then
                warn "无法解析目标目录，已跳过: ${line}"
                ((fail_count++))
                continue
            fi
        fi

        # 已存在则跳过
        if [[ -f "$target_path" ]]; then
            log "已存在，跳过: $(basename "$target_path")"
            ((success_count++))
            continue
        fi

        local ok=1

        # 优先使用 hf / modelscope 精确下载单个文件
        if hf_cli_download_file "$normalized_url" "$target_path"; then
            ok=0
        elif ms_cli_download_file "$normalized_url" "$target_path"; then
            ok=0
        elif download_file "$normalized_url" "$target_path"; then
            ok=0
        fi

        if [[ $ok -eq 0 ]]; then
            ((success_count++))
            log "完成: $(basename "$target_path")"
        else
            ((fail_count++))
            warn "失败: ${line}"
        fi
    done < "$CONFIG_FILE"

    echo "########################################"
    log "下载完成: 成功 ${success_count} 个, 失败 ${fail_count} 个"

    if [[ $fail_count -ne 0 ]]; then
        warn "部分文件下载失败，可检查网络或手动下载后放置到对应目录。"
    fi
}

main "$@"


