#!/bin/bash
# Script to start ChromaDB server for local development

echo "🚀 啟動 ChromaDB 伺服器..."

# Check if Docker is available
if command -v docker &> /dev/null; then
    echo "📦 使用 Docker 啟動 ChromaDB..."
    
    # Check if container is already running
    if docker ps | grep -q chromadb; then
        echo "✅ ChromaDB 容器已在運行中"
        docker ps | grep chromadb
    else
        # Start ChromaDB container
        echo "🔧 啟動新的 ChromaDB 容器..."
        docker run -d \
            --name chromadb \
            -p 8000:8000 \
            -v "$(pwd)/chroma_db:/chroma/chroma" \
            chromadb/chroma:latest
        
        echo "✅ ChromaDB 已啟動在 http://localhost:8000"
        echo "💾 資料儲存在: $(pwd)/chroma_db"
    fi
else
    echo "❌ Docker 未安裝"
    echo ""
    echo "請選擇以下方式之一："
    echo "1. 安裝 Docker: https://www.docker.com/get-started"
    echo "2. 使用 Python 啟動 ChromaDB:"
    echo "   pip install chromadb"
    echo "   chroma run --path ./chroma_db --port 8000"
    echo ""
    echo "或修改 .env 檔案，移除 CHROMA_URL 設定以使用其他向量資料庫方案"
fi

