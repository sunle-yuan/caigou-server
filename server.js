// 采购管家 - 后端同步服务
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8080;
const HOST = '0.0.0.0';
const DATA_FILE = path.join(__dirname, 'data.json');

// 初始化数据
function loadData() {
    try {
        if (fs.existsSync(DATA_FILE)) {
            return JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
        }
    } catch (e) { /* ignore */ }
    return { users: [], demands: [], orders: [], qrcodes: {} };
}

function saveData(data) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

// 简单的 CORS JSON API
function sendJson(res, code, data) {
    res.writeHead(code, {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    });
    res.end(JSON.stringify(data));
}

function getBody(req) {
    return new Promise((resolve) => {
        let body = '';
        req.on('data', chunk => body += chunk);
        req.on('end', () => {
            try { resolve(JSON.parse(body || '{}')); }
            catch (e) { resolve({}); }
        });
    });
}

const server = http.createServer(async (req, res) => {
    // CORS preflight
    if (req.method === 'OPTIONS') {
        sendJson(res, 200, { ok: true });
        return;
    }

    const url = new URL(req.url, `http://${req.headers.host}`);
    const pathname = url.pathname;
    const data = loadData();

    try {
        // =================== 用户相关 ===================
        if (pathname === '/api/users/findByPhone' && req.method === 'GET') {
            const phone = url.searchParams.get('phone');
            const user = data.users.find(u => u.phone === phone);
            sendJson(res, 200, { data: user || null });

        } else if (pathname === '/api/users/findByUid' && req.method === 'GET') {
            const uid = url.searchParams.get('uid');
            const user = data.users.find(u => u.uid === uid);
            sendJson(res, 200, { data: user || null });

        } else if (pathname === '/api/users/findBoss' && req.method === 'GET') {
            const boss = data.users.find(u => u.role === 'BOSS');
            sendJson(res, 200, { data: boss || null });

        } else if (pathname === '/api/users/findByInviteCode' && req.method === 'GET') {
            const code = url.searchParams.get('code');
            const user = data.users.find(u => u.role === 'BOSS' && u.inviteCode === code);
            sendJson(res, 200, { data: user || null });

        } else if (pathname === '/api/users/findStaffByBoss' && req.method === 'GET') {
            const bossUid = url.searchParams.get('bossUid');
            const staff = data.users.filter(u => u.role === 'STAFF' && u.bossUid === bossUid);
            sendJson(res, 200, { data: staff });

        } else if (pathname === '/api/users/add' && req.method === 'POST') {
            const body = await getBody(req);
            data.users.push(body);
            saveData(data);
            sendJson(res, 200, { data: body });

        // =================== 需求相关 ===================
        } else if (pathname === '/api/demands/getBySubmitter' && req.method === 'GET') {
            const uid = url.searchParams.get('uid');
            const demands = data.demands.filter(d => d.submitterUid === uid);
            sendJson(res, 200, { data: demands });

        } else if (pathname === '/api/demands/getPending' && req.method === 'GET') {
            const demands = data.demands.filter(d => d.status === 'PENDING');
            sendJson(res, 200, { data: demands });

        } else if (pathname === '/api/demands/add' && req.method === 'POST') {
            const body = await getBody(req);
            data.demands.push(body);
            saveData(data);
            sendJson(res, 200, { data: body });

        } else if (pathname === '/api/demands/update' && req.method === 'POST') {
            const body = await getBody(req);
            const idx = data.demands.findIndex(d => d.id === body.id);
            if (idx >= 0) data.demands[idx] = body;
            saveData(data);
            sendJson(res, 200, { data: body });

        } else if (pathname === '/api/demands/getById' && req.method === 'GET') {
            const id = url.searchParams.get('id');
            const demand = data.demands.find(d => d.id === id);
            sendJson(res, 200, { data: demand || null });

        // =================== 订单相关 ===================
        } else if (pathname === '/api/orders/getByBoss' && req.method === 'GET') {
            const bossUid = url.searchParams.get('bossUid');
            const orders = data.orders.filter(o => o.bossUid === bossUid);
            sendJson(res, 200, { data: orders });

        } else if (pathname === '/api/orders/getByStaff' && req.method === 'GET') {
            const uid = url.searchParams.get('uid');
            const userDemands = data.demands.filter(d => d.submitterUid === uid).map(d => d.id);
            const orders = data.orders.filter(o =>
                o.demandIds && o.demandIds.some(did => userDemands.includes(did))
            );
            sendJson(res, 200, { data: orders });

        } else if (pathname === '/api/orders/add' && req.method === 'POST') {
            const body = await getBody(req);
            data.orders.push(body);
            saveData(data);
            sendJson(res, 200, { data: body });

        } else if (pathname === '/api/orders/update' && req.method === 'POST') {
            const body = await getBody(req);
            const idx = data.orders.findIndex(o => o.id === body.id);
            if (idx >= 0) data.orders[idx] = body;
            saveData(data);
            sendJson(res, 200, { data: body });

        } else if (pathname === '/api/orders/getById' && req.method === 'GET') {
            const id = url.searchParams.get('id');
            const order = data.orders.find(o => o.id === id);
            sendJson(res, 200, { data: order || null });

        // =================== 全量同步 ===================
        } else if (pathname === '/api/sync/full' && req.method === 'GET') {
            sendJson(res, 200, { data });

        } else if (pathname === '/api/sync/full' && req.method === 'POST') {
            const body = await getBody(req);
            if (body.demands) data.demands = body.demands;
            if (body.orders) data.orders = body.orders;
            if (body.users) data.users = body.users;
            saveData(data);
            sendJson(res, 200, { data: { ok: true } });

        } else if (pathname === '/api/ping' && req.method === 'GET') {
            sendJson(res, 200, { ok: true, time: Date.now() });

        } else {
            sendJson(res, 404, { error: 'not found' });
        }
    } catch (e) {
        sendJson(res, 500, { error: e.message });
    }
});

server.listen(PORT, HOST, () => {
    console.log(`采购管家后端已启动: http://${HOST}:${PORT}`);
    console.log(`监听端口: ${PORT}`);
    console.log(`环境变量 PORT = ${process.env.PORT || '(未设置，使用默认 8080)'}`);
});
