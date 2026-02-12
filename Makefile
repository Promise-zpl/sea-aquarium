.PHONY: help setup start start-gpu start-cpu stop restart logs build clean status shell-backend shell-comfyui shell-frontend health

# 默认目标
.DEFAULT_GOAL := help

# 颜色定义
BLUE := \033[0;34m
GREEN := \033[0;32m
YELLOW := \033[1;33m
NC := \033[0m # No Color

# Docker Compose 文件
COMPOSE_FILE_GPU := docker-compose.yml
COMPOSE_FILE_CPU := docker-compose.cpu.yml

help: ## 显示此帮助信息
	@echo "$(BLUE)SeaGlyph Docker 管理命令$(NC)"
	@echo "$(BLUE)━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━$(NC)"
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "$(GREEN)%-20s$(NC) %s\n", $$1, $$2}'

setup: ## 初始化项目（创建必要目录和配置文件）
	@echo "$(BLUE)初始化 SeaGlyph 项目...$(NC)"
	@mkdir -p storage storage-models/models storage-models/hf-hub storage-models/torch-hub
	@mkdir -p storage-user/input storage-user/output storage-user/workflows
	@mkdir -p backend/outputs backend/workflows
	@if [ ! -f backend/.env ]; then \
		if [ -f backend/.env.example ]; then \
			cp backend/.env.example backend/.env; \
			echo "$(GREEN)✓ 已创建 backend/.env$(NC)"; \
		fi \
	fi
	@if [ ! -f .env ]; then \
		if [ -f .env.example ]; then \
			cp .env.example .env; \
			echo "$(GREEN)✓ 已创建 .env$(NC)"; \
		fi \
	fi
	@echo "$(GREEN)✓ 项目初始化完成$(NC)"

start: ## 自动检测并启动服务（推荐）
	@chmod +x scripts/start.sh
	@./scripts/start.sh

start-gpu: setup ## 启动服务（GPU模式）
	@echo "$(BLUE)启动 SeaGlyph (GPU模式)...$(NC)"
	@docker-compose -f $(COMPOSE_FILE_GPU) up -d --build
	@echo "$(GREEN)✓ 服务已启动 (GPU模式)$(NC)"
	@make status
	@make show-urls

start-cpu: setup ## 启动服务（CPU模式）
	@echo "$(BLUE)启动 SeaGlyph (CPU模式)...$(NC)"
	@docker-compose -f $(COMPOSE_FILE_CPU) up -d --build
	@echo "$(GREEN)✓ 服务已启动 (CPU模式)$(NC)"
	@make status
	@make show-urls

stop: ## 停止所有服务
	@echo "$(BLUE)停止 SeaGlyph 服务...$(NC)"
	@docker-compose -f $(COMPOSE_FILE_GPU) down 2>/dev/null || true
	@docker-compose -f $(COMPOSE_FILE_CPU) down 2>/dev/null || true
	@echo "$(GREEN)✓ 服务已停止$(NC)"

restart: ## 重启所有服务
	@echo "$(BLUE)重启 SeaGlyph 服务...$(NC)"
	@make stop
	@make start

restart-gpu: ## 重启服务（GPU模式）
	@docker-compose -f $(COMPOSE_FILE_GPU) restart
	@echo "$(GREEN)✓ 服务已重启 (GPU模式)$(NC)"

restart-cpu: ## 重启服务（CPU模式）
	@docker-compose -f $(COMPOSE_FILE_CPU) restart
	@echo "$(GREEN)✓ 服务已重启 (CPU模式)$(NC)"

logs: ## 查看所有服务日志
	@docker-compose logs -f

logs-backend: ## 查看Backend日志
	@docker-compose logs -f backend

logs-comfyui: ## 查看ComfyUI日志
	@docker-compose logs -f comfyui

logs-frontend: ## 查看Frontend日志
	@docker-compose logs -f frontend

build: ## 重新构建所有镜像
	@echo "$(BLUE)重新构建镜像...$(NC)"
	@docker-compose -f $(COMPOSE_FILE_GPU) build --no-cache
	@echo "$(GREEN)✓ 镜像构建完成$(NC)"

build-backend: ## 重新构建Backend镜像
	@docker-compose build --no-cache backend

build-frontend: ## 重新构建Frontend镜像
	@docker-compose build --no-cache frontend

clean: ## 清理所有容器、镜像和卷
	@echo "$(YELLOW)警告: 这将删除所有 SeaGlyph 相关的容器、镜像和卷$(NC)"
	@read -p "确认继续？[y/N] " -n 1 -r; \
	echo; \
	if [[ $$REPLY =~ ^[Yy]$$ ]]; then \
		docker-compose -f $(COMPOSE_FILE_GPU) down -v --rmi all 2>/dev/null || true; \
		docker-compose -f $(COMPOSE_FILE_CPU) down -v --rmi all 2>/dev/null || true; \
		echo "$(GREEN)✓ 清理完成$(NC)"; \
	else \
		echo "$(BLUE)取消清理$(NC)"; \
	fi

status: ## 查看服务状态
	@echo "$(BLUE)服务状态:$(NC)"
	@docker-compose ps

health: ## 检查服务健康状态
	@echo "$(BLUE)检查服务健康状态...$(NC)"
	@echo "$(YELLOW)Backend:$(NC)"
	@curl -s http://localhost:9101/health | jq '.' 2>/dev/null || echo "Backend 未响应"
	@echo ""
	@echo "$(YELLOW)ComfyUI:$(NC)"
	@curl -s http://localhost:9200/ >/dev/null 2>&1 && echo "$(GREEN)✓ ComfyUI 运行正常$(NC)" || echo "$(YELLOW)ComfyUI 未响应$(NC)"
	@echo ""
	@echo "$(YELLOW)Frontend:$(NC)"
	@curl -s http://localhost:3000/ >/dev/null 2>&1 && echo "$(GREEN)✓ Frontend 运行正常$(NC)" || echo "$(YELLOW)Frontend 未响应$(NC)"

shell-backend: ## 进入Backend容器shell
	@docker-compose exec backend bash

shell-comfyui: ## 进入ComfyUI容器shell
	@docker-compose exec comfyui bash

shell-frontend: ## 进入Frontend容器shell
	@docker-compose exec frontend sh

show-urls: ## 显示访问地址
	@echo ""
	@echo "$(GREEN)━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━$(NC)"
	@echo "$(GREEN)🎉 SeaGlyph 服务已启动！$(NC)"
	@echo "$(GREEN)━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━$(NC)"
	@echo ""
	@echo "🌐 前端界面:     $(BLUE)http://localhost:3000$(NC)"
	@echo "🔧 后端 API:     $(BLUE)http://localhost:9101$(NC)"
	@echo "📚 API 文档:     $(BLUE)http://localhost:9101/docs$(NC)"
	@echo "🎨 ComfyUI:      $(BLUE)http://localhost:9200$(NC)"
	@echo ""
	@echo "$(GREEN)━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━$(NC)"
	@echo ""

update: ## 拉取最新镜像并重启服务
	@echo "$(BLUE)更新 SeaGlyph...$(NC)"
	@docker-compose pull comfyui
	@docker-compose up -d --build
	@echo "$(GREEN)✓ 更新完成$(NC)"

ps: status ## 查看服务状态（别名）

down: stop ## 停止服务（别名）

up: start ## 启动服务（别名）
