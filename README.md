# 采购管家 - 后端同步服务

## 本地运行

```bash
node server.js
# 输出: 采购管家后端已启动: http://0.0.0.0:8080
```

## 部署到 Railway.app

### 方式一：从 GitHub 自动部署（推荐）

1. 把 server/ 整个目录推送到你的 GitHub 仓库（可以不公开）
2. 打开 https://railway.app  → 注册（GitHub 账号直接登录）
3. Dashboard → **New Project** → **Deploy from GitHub repo**
4. 选你存 server 代码的仓库
5. Railway 自动检测 `package.json`，自动运行 `npm start`
6. 部署完成后 Railway 会自动分配域名，如 `https://caigou-server.up.railway.app`
7. 在 Android App 的 `App.kt` 中把 `SERVER_URL` 改为 Railway 给的域名

### 方式二：用 Railway CLI

```bash
npm i -g @railway/cli
railway login
railway init
railway up
```

## 注意事项

- Railway 免费额度：每月 $5 或 500 小时，个人项目完全够用
- 数据存 `data.json`（Railway 重启会丢失）。想持久化改用 SQLite 或 MongoDB
- 部署后记得测一下：`curl https://你的域名/api/ping`
