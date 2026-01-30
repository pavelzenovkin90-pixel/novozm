const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const url = require('url');

const PORT = 3000;
const USERS_FILE = path.join(__dirname, '..', 'data.txt');

// Hash password
function hashPassword(password) {
    return crypto.createHash('sha256').update(password).digest('hex');
}

// Read users from file
function readUsers() {
    try {
        if (!fs.existsSync(USERS_FILE)) {
            fs.writeFileSync(USERS_FILE, '', 'utf8');
            return [];
        }
        const data = fs.readFileSync(USERS_FILE, 'utf8');
        if (!data.trim()) return [];
        return data.split('\n').filter(line => line.trim()).map(line => JSON.parse(line));
    } catch (error) {
        console.error('Error reading users:', error);
        return [];
    }
}

// Write users to file
function writeUsers(users) {
    try {
        const content = users.map(u => JSON.stringify(u)).join('\n');
        fs.writeFileSync(USERS_FILE, content, 'utf8');
        return true;
    } catch (error) {
        console.error('Error writing users:', error);
        return false;
    }
}

// Handle CORS
function setCORS(res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

// Parse request body
function parseBody(req, callback) {
    let body = '';
    req.on('data', chunk => {
        body += chunk.toString();
    });
    req.on('end', () => {
        try {
            const data = JSON.parse(body);
            callback(null, data);
        } catch (error) {
            callback(error);
        }
    });
}

const server = http.createServer((req, res) => {
    const parsedUrl = url.parse(req.url, true);
    const pathname = parsedUrl.pathname;
    
    // CORS preflight
    if (req.method === 'OPTIONS') {
        setCORS(res);
        res.writeHead(200);
        res.end();
        return;
    }
    
    setCORS(res);
    
    // Register
    if (pathname === '/api/register' && req.method === 'POST') {
        parseBody(req, (error, data) => {
            if (error) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Invalid JSON' }));
                return;
            }
            
            const { email, password } = data;
            
            if (!email || !password) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Email и пароль обязательны' }));
                return;
            }
            
            const users = readUsers();
            
            // Check if user exists
            if (users.find(u => u.email === email.toLowerCase())) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'User already exists' }));
                return;
            }
            
            // Create new user
            const newUser = {
                id: 'user_' + Date.now(),
                email: email.toLowerCase(),
                password: hashPassword(password),
                createdAt: new Date().toISOString()
            };
            
            users.push(newUser);
            if (!writeUsers(users)) {
                res.writeHead(500, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Database error' }));
                return;
            }
            
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ 
                success: true, 
                user: {
                    id: newUser.id,
                    email: newUser.email,
                    createdAt: newUser.createdAt
                }
            }));
        });
        return;
    }
    
    // Login
    if (pathname === '/api/login' && req.method === 'POST') {
        parseBody(req, (error, data) => {
            if (error) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Invalid JSON' }));
                return;
            }
            
            const { email, password } = data;
            const users = readUsers();
            const user = users.find(u => u.email === email.toLowerCase() && u.password === hashPassword(password));
            
            if (!user) {
                res.writeHead(401, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Invalid email or password' }));
                return;
            }
            
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({
                user: {
                    id: user.id,
                    email: user.email,
                    createdAt: user.createdAt
                }
            }));
        });
        return;
    }
    
    // Delete user
    if (pathname === '/api/delete' && req.method === 'POST') {
        parseBody(req, (error, data) => {
            if (error) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Invalid JSON' }));
                return;
            }
            
            const { email } = data;
            
            if (!email) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Email required' }));
                return;
            }
            
            let users = readUsers();
            const userIndex = users.findIndex(u => u.email === email.toLowerCase());
            
            if (userIndex === -1) {
                res.writeHead(404, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'User not found' }));
                return;
            }
            
            users.splice(userIndex, 1);
            if (!writeUsers(users)) {
                res.writeHead(500, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Database error' }));
                return;
            }
            
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ success: true, message: 'Account deleted' }));
        });
        return;
    }
    
    // 404
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(PORT, () => {
    console.log(`🚜 Сервер "Новоз М" запущен на http://localhost:${PORT}`);
    console.log(`📁 Файл данных: ${USERS_FILE}`);
});
