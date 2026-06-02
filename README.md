# 🪄 Expecto Patronum

融合手机陀螺仪传感器与前端粒子特效的魔法杖交互项目，灵感来源于《哈利·波特》系列。挥动手机，在屏幕上施放魔法咒语。

![架构](docs/design.md)

---

## ✨ 已实现的咒语

| 按键 | 咒语 | 效果 |
|------|------|------|
| `1` | **Lumos** | 金色光芒从屏幕中心绽放，照亮全屏 |
| `2` | **Expecto Patronum** | 银白色守护神粒子从中心向外爆发 |
| `3` | **Wingardium Leviosa** | 蓝绿色粒子漂浮上升，带尾迹残影 |

---

## 🚀 快速启动

### 1. 安装依赖

```bash
cd server
pip3 install -r requirements.txt
cd ..
```

### 2. 启动服务

```bash
./start.sh
```

或直接分别启动：

```bash
# 终端 1：启动 WebSocket 服务器
cd server && python3 server.py

# 终端 2：启动手机端页面服务
cd wand && python3 -m http.server 8080
```

### 3. 访问页面

- **手机端**（魔法杖）：浏览器访问 `http://<电脑IP>:8080`
- **电脑端**（特效展示）：浏览器打开 `display/index.html`

> ⚠️ iOS 用户：DeviceOrientation API 需要 HTTPS 或用户手势触发权限。

---

## 📁 目录结构

```
├── server/
│   ├── server.py          # WebSocket 服务器 + 手势识别引擎
│   └── requirements.txt   # Python 依赖
├── wand/
│   └── index.html         # 手机端传感器页面（部署到局域网）
├── display/
│   ├── index.html         # 电脑端展示页面
│   ├── particles.js       # Canvas 粒子系统
│   ├── spells.js          # 各咒语特效定义
│   └── style.css          # 暗色魔法风格样式
├── docs/
│   └── design.md          # 设计文档
├── start.sh               # 一键启动脚本
└── README.md
```

---

## 🧙 手势识别（手机端）

| 咒语 | 手势动作 |
|------|----------|
| Lumos | 快速向上挑腕（beta 变化 > 40°，< 300ms） |
| Expecto Patronum | 前推 + 顺时针旋转腕部（beta 减小 > 30°，alpha 旋转 > 90°） |
| Wingardium Leviosa | 向上挑 → 停顿 → 水平横扫 |

---

## 🛠 开发提示

- **键盘调试**：在电脑端页面按 `1`/`2`/`3` 可直接触发对应咒语（无需手机）
- **粒子数上限**：低端设备若卡顿，可在 `particles.js` 中降低粒子数量
- **手势灵敏度**：在 `server/server.py` 中调整各咒语的阈值参数

---

*Expecto Patronum — "I expect a guardian." 愿这根魔法杖，守护你童年的魔法。*
