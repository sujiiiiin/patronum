"""
Expecto Patronum - WebSocket Server + Gesture Recognizer
"""

import asyncio
import json
import os
import ssl
import time
from collections import deque
from typing import Optional

import websockets

# ──────────────────────────────────────────────
# 配置
# ──────────────────────────────────────────────
HOST = "0.0.0.0"
PORT = 8765

# 姿态历史滑动窗口（约 2 秒，按 60Hz）
HISTORY_MAXLEN = 120

# ──────────────────────────────────────────────
# 手势识别引擎
# ──────────────────────────────────────────────

class GestureRecognizer:
    def __init__(self):
        self.history = deque(maxlen=HISTORY_MAXLEN)
        self.cooldowns = {
            "Lumos": 0,
            "Expecto Patronum": 0,
            "Wingardium Leviosa": 0,
        }
        self.cooldown_duration = {
            "Lumos": 2.0,
            "Expecto Patronum": 5.0,
            "Wingardium Leviosa": 3.0,
        }

        # Wingardium Leviosa 多步检测状态机
        self.wing_step = 0          # 0=idle, 1=向上挑, 2=停顿中
        self.wing_step_time = 0
        self.wing_start_beta = 0

    def feed(self, alpha: float, beta: float, gamma: float) -> Optional[str]:
        """
        接收一帧姿态数据，返回识别到的咒语名或 None
        """
        now = time.time()
        self.history.append({
            "t": now,
            "alpha": alpha,
            "beta": beta,
            "gamma": gamma,
        })

        # 清理冷却
        for spell in self.cooldowns:
            if now - self.cooldowns[spell] > self.cooldown_duration[spell]:
                self.cooldowns[spell] = 0

        result = self._detect(now, alpha, beta, gamma)
        if result:
            self.cooldowns[result] = now
            print(f"[SPELL RECOGNIZED] {result}")
        return result

    def _detect(self, now: float, alpha: float, beta: float, gamma: float) -> Optional[str]:
        if len(self.history) < 3:
            return None

        # 取最近几帧计算变化量
        recent = list(self.history)[-10:]
        dt = recent[-1]["t"] - recent[0]["t"]
        if dt < 0.05:
            return None

        delta_beta = recent[-1]["beta"] - recent[0]["beta"]
        delta_gamma = recent[-1]["gamma"] - recent[0]["gamma"]
        # 处理 alpha 跨越 0/360 的 wrapping
        raw_delta_alpha = recent[-1]["alpha"] - recent[0]["alpha"]
        if raw_delta_alpha > 180:
            raw_delta_alpha -= 360
        elif raw_delta_alpha < -180:
            raw_delta_alpha += 360
        delta_alpha = raw_delta_alpha

        # ── Lumos ─────────────────────────────
        # beta 变化量 > 40° 向上，完成时间 < 300ms
        if self.cooldowns["Lumos"] == 0:
            if delta_beta > 40 and dt < 0.35:
                return "Lumos"

        # ── Expecto Patronum ──────────────────
        # 前推（beta 减小 > 30°）+ alpha 顺时针旋转 > 90° + 300ms~1000ms
        if self.cooldowns["Expecto Patronum"] == 0:
            if delta_beta < -30 and delta_alpha > 90 and 0.3 <= dt <= 1.2:
                return "Expecto Patronum"

        # ── Wingardium Leviosa ────────────────
        # Step 1: beta 向上变化 > 30°
        # Step 2: 停顿 200~500ms（变化量 < 5°）
        # Step 3: gamma 变化 > 45° 横扫
        if self.cooldowns["Wingardium Leviosa"] == 0:
            if self.wing_step == 0:
                if delta_beta > 30:
                    self.wing_step = 1
                    self.wing_step_time = now
                    self.wing_start_beta = beta
            elif self.wing_step == 1:
                pause_time = now - self.wing_step_time
                if abs(delta_beta) < 5 and 0.15 <= pause_time <= 0.7:
                    self.wing_step = 2
                    self.wing_step_time = now
                elif pause_time > 0.7:
                    self.wing_step = 0
            elif self.wing_step == 2:
                sweep_time = now - self.wing_step_time
                if abs(delta_gamma) > 45 and sweep_time <= 0.6:
                    self.wing_step = 0
                    return "Wingardium Leviosa"
                elif sweep_time > 0.6:
                    self.wing_step = 0

        return None


recognizer = GestureRecognizer()

# ──────────────────────────────────────────────
# WebSocket 服务器
# ──────────────────────────────────────────────

clients_display = set()
phone_ws = None


async def phone_handler(ws):
    """接收手机端的姿态数据"""
    global phone_ws
    phone_ws = ws
    print("[PHONE] 已连接")
    try:
        async for message in ws:
            try:
                data = json.loads(message)
                alpha = data.get("alpha", 0)
                beta = data.get("beta", 0)
                gamma = data.get("gamma", 0)

                # 手势识别
                spell = recognizer.feed(alpha, beta, gamma)

                # 转发给所有 display 客户端
                payload = {
                    "type": "motion",
                    "alpha": alpha,
                    "beta": beta,
                    "gamma": gamma,
                }
                if spell:
                    payload["spell"] = spell

                if clients_display:
                    await asyncio.gather(
                        *[c.send(json.dumps(payload)) for c in clients_display if c.state == 1]
                    )
            except Exception as e:
                print(f"[PHONE] 数据处理异常: {e}")
    except websockets.exceptions.ConnectionClosed:
        pass
    finally:
        phone_ws = None
        print("[PHONE] 已断开")


async def display_handler(ws):
    """电脑端展示页面连接"""
    clients_display.add(ws)
    print(f"[DISPLAY] 已连接 (当前 {len(clients_display)} 个)")
    try:
        await ws.wait_closed()
    finally:
        clients_display.discard(ws)
        print(f"[DISPLAY] 已断开 (当前 {len(clients_display)} 个)")


async def route(websocket):
    path = websocket.request.path
    if path == "/phone":
        await phone_handler(websocket)
    elif path == "/display":
        await display_handler(websocket)
    else:
        print(f"[WARN] 未知路径: {path}")
        await websocket.close()


def get_ssl_context():
    """如果 certs/ 目录存在证书，返回 SSL 上下文"""
    base = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    cert_path = os.path.join(base, "certs", "cert.pem")
    key_path = os.path.join(base, "certs", "key.pem")
    if os.path.exists(cert_path) and os.path.exists(key_path):
        ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        ctx.load_cert_chain(cert_path, key_path)
        return ctx
    return None


async def main():
    ssl_ctx = get_ssl_context()
    if ssl_ctx:
        print(f"🪄 WandServer running on wss://{HOST}:{PORT}")
        async with websockets.serve(route, HOST, PORT, ssl=ssl_ctx):
            await asyncio.Future()
    else:
        print(f"🪄 WandServer running on ws://{HOST}:{PORT}")
        async with websockets.serve(route, HOST, PORT):
            await asyncio.Future()


if __name__ == "__main__":
    asyncio.run(main())
