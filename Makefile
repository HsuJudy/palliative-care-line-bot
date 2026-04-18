# LINE Bot 快速開發工具
# 使用方式: make <command> [ARGS="..."]

.PHONY: help test-webhook test-rapid test-send

help:
	@echo "LINE Bot 快速開發工具"
	@echo ""
	@echo "可用命令:"
	@echo "  make test-webhook MSG=\"你的訊息\"     - 測試單一 Webhook 事件"
	@echo "  make test-rapid                        - 執行完整測試套件"
	@echo "  make test-send MSG=\"你的訊息\"        - 直接發送訊息到 Bot"
	@echo ""
	@echo "範例:"
	@echo "  make test-webhook MSG=\"你好\""
	@echo "  make test-rapid"
	@echo "  make test-send MSG=\"測試訊息\""

test-webhook:
	@if [ -z "$(MSG)" ]; then \
		echo "❌ 錯誤: 請提供 MSG 參數"; \
		echo "💡 用法: make test-webhook MSG=\"你的訊息\""; \
		exit 1; \
	fi
	@node line_testing/scripts/test-webhook.js "$(MSG)"

test-rapid:
	@node line_testing/scripts/rapid-test.js

test-send:
	@if [ -z "$(MSG)" ]; then \
		echo "❌ 錯誤: 請提供 MSG 參數"; \
		echo "💡 用法: make test-send MSG=\"你的訊息\""; \
		exit 1; \
	fi
	@node line_testing/scripts/send-test-message.js "$(MSG)"

