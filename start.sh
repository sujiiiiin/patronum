#!/bin/bash
# Expecto Patronum 启动脚本

set -e

echo "🪄 Expecto Patronum 启动中..."

# 获取本机局域网 IP
IP=$(python3 -c "import socket; s=socket.socket(socket.AF_INET,socket.SOCK_DGRAM); s.connect(('8.8.8.8',80)); print(s.getsockname()[0]); s.close()" 2>/dev/null || echo "localhost")

# 检查证书是否存在
CERT_DIR="$(cd "$(dirname "$0")" && pwd)/certs"
if [ -f "$CERT_DIR/cert.pem" ] && [ -f "$CERT_DIR/key.pem" ]; then
  HAS_CERT=1
else
  HAS_CERT=0
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  🖥️  电脑端展示:   http://$IP:3000"
echo "                   (或直接用浏览器打开 display/index.html)"
echo ""
if [ "$HAS_CERT" -eq 1 ]; then
  echo "  🔒 手机端(HTTPS): https://$IP:8443  ← 推荐"
  echo "  📱 手机端(HTTP):  http://$IP:8080   (备用)"
else
  echo "  📱 手机端(HTTP):  http://$IP:8080"
fi
echo ""
if [ "$HAS_CERT" -eq 1 ]; then
  echo "  🔌 WebSocket:     wss://$IP:8765"
else
  echo "  🔌 WebSocket:     ws://$IP:8765"
fi
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

if [ "$HAS_CERT" -eq 1 ]; then
  echo "💡 手机访问 HTTPS 时，浏览器会提示「不安全」，请点击「高级」→「继续前往」"
  echo ""
fi

echo "按 Ctrl+C 停止所有服务"
echo ""

BASE_DIR="$(cd "$(dirname "$0")" && pwd)"

# 启动 Display 页面 HTTP 服务
cd "$BASE_DIR/server"
python3 display_server.py &
DISPLAY_PID=$!

# 启动 WebSocket 服务器（自动检测证书，有则启用 WSS）
python3 server.py &
SERVER_PID=$!

# 启动手机端静态页面服务（HTTP 备用）
cd "$BASE_DIR/wand"
python3 -m http.server 8080 &
HTTP_PID=$!

# 如果有证书，同时启动 HTTPS 服务
if [ "$HAS_CERT" -eq 1 ]; then
  cd "$BASE_DIR/server"
  python3 https_server.py &
  HTTPS_PID=$!
fi

# 捕获退出信号，清理进程
cleanup() {
    echo ""
    echo "🛑 停止服务..."
    kill $DISPLAY_PID $SERVER_PID $HTTP_PID 2>/dev/null || true
    if [ "$HAS_CERT" -eq 1 ]; then
      kill $HTTPS_PID 2>/dev/null || true
    fi
    wait 2>/dev/null || true
    exit 0
}
trap cleanup INT TERM

wait
