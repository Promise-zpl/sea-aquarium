# builder-image
builder-image 是用于构建sea-aquarium后端image

## Metax
需要从[沐曦开发者网站](https://developer.metax-tech.com/softnova/docker)获取基线image的docker pull命令,拉取base_image

![img.png](picture/img.png)

### 构建命令
```shell
cd sea-aquarium/builder-image/

# 构建swr.cn-east-3.myhuaweicloud.com/cloud-mdgx/sea-aquarium-metax-comfyui:latest
BUILDX_NO_DEFAULT_ATTESTATIONS=1 docker compose -f metax/docker-compose.yml build
 
# 通过 TAG 参数可以构建 tag 为 v1.0.0 的 image
BUILDX_NO_DEFAULT_ATTESTATIONS=1 TAG=v1.0.0 docker compose -f metax/docker-compose.yml build
```

## Nvidia
```shell
cd sea-aquarium/builder-image/

# 构建 swr.cn-east-3.myhuaweicloud.com/cloud-mdgx/sea-aquarium-nv-comfyui:latest
BUILDX_NO_DEFAULT_ATTESTATIONS=1 docker compose -f nvidia/docker-compose.yml build

# 通过 TAG 参数可以构建 tag 为 v1.0.0 的 image
BUILDX_NO_DEFAULT_ATTESTATIONS=1 TAG=v1.0.0 docker compose -f nvidia/docker-compose.yml build

```