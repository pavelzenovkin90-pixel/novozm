// ==================== AUTH MANAGEMENT ====================

// Validate email format
function isValidEmail(email) {
    if (!email.includes('@')) {
        return { valid: false, reason: 'Email должен содержать символ @' };
    }
    
    const [localPart, domain] = email.split('@');
    
    if (!localPart || localPart.length < 1) {
        return { valid: false, reason: 'Введите символы перед @' };
    }
    
    if (!domain) {
        return { valid: false, reason: 'Введите домен после @' };
    }
    
    const validEmailRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!validEmailRegex.test(email)) {
        return { valid: false, reason: 'Email содержит недопустимые символы' };
    }
    
    return { valid: true };
}

// Switch between login and register tabs
function switchAuthTab(tab) {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const tabs = document.querySelectorAll('.auth-tab');
    
    tabs.forEach(t => t.classList.remove('active'));
    
    if (tab === 'login') {
        loginForm.classList.add('active');
        registerForm.classList.remove('active');
        tabs[0].classList.add('active');
    } else {
        registerForm.classList.add('active');
        loginForm.classList.remove('active');
        tabs[1].classList.add('active');
    }
}

// ==================== PASSWORD HASHING ====================

// Simple password hash (not cryptographically secure, for demo only)
function simpleHash(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    return 'hash_' + Math.abs(hash).toString(36);
}

// Verify password against hash
function verifyPassword(inputPassword, storedHash) {
    return simpleHash(inputPassword) === storedHash;
}

// ==================== LOCAL STORAGE DATABASE ====================

// Get all users from localStorage
function getAllUsers() {
    const stored = localStorage.getItem('users_db');
    if (!stored) return [];
    try {
        return JSON.parse(stored);
    } catch (e) {
        console.error('Error parsing users_db:', e);
        return [];
    }
}

// Save users to localStorage
function saveUsers(users) {
    try {
        localStorage.setItem('users_db', JSON.stringify(users));
        return true;
    } catch (e) {
        console.error('Error saving users_db:', e);
        return false;
    }
}

// ==================== AUTHENTICATION FUNCTIONS ====================

// Register new user (synchronous, localStorage only)
function createUser(email, password) {
    email = email.toLowerCase().trim();
    
    // Validate email
    const emailValid = isValidEmail(email);
    if (!emailValid.valid) {
        return { success: false, error: emailValid.reason };
    }
    
    // Validate password
    if (!password || password.length < 4) {
        return { success: false, error: 'Пароль должен содержать минимум 4 символа' };
    }
    
    if (password.length > 100) {
        return { success: false, error: 'Пароль слишком длинный' };
    }
    
    // Check if user already exists
    const users = getAllUsers();
    if (users.some(u => u.email === email)) {
        return { success: false, error: 'Этот email уже зарегистрирован' };
    }
    
    // Create new user
    const newUser = {
        email: email,
        password: simpleHash(password),
        accountType: 'basic',
        created: new Date().toISOString(),
        lastLogin: null,
        stats: {
            logins: 0,
            lastActivity: null
        }
    };
    
    // Add to users list
    users.push(newUser);
    
    // Save to localStorage
    if (saveUsers(users)) {
        return { success: true, message: 'Аккаунт создан успешно' };
    } else {
        return { success: false, error: 'Ошибка при сохранении данных' };
    }
}

// Login user (synchronous, localStorage only)
function loginUserFunc(email, password) {
    email = email.toLowerCase().trim();
    
    // Validate inputs
    if (!email || !password) {
        return { success: false, error: 'Введите email и пароль' };
    }
    
    // Get users from localStorage
    const users = getAllUsers();
    
    // Find user
    const user = users.find(u => u.email === email);
    if (!user) {
        return { success: false, error: 'Пользователь не найден' };
    }
    
    // Verify password
    if (!verifyPassword(password, user.password)) {
        return { success: false, error: 'Неверный пароль' };
    }
    
    // Update last login and stats
    user.lastLogin = new Date().toISOString();
    user.stats.logins++;
    user.stats.lastActivity = new Date().toISOString();
    
    // Save updated users
    saveUsers(users);
    
    // Set current user in memory and localStorage
    currentUser = {
        email: user.email,
        accountType: user.accountType,
        created: user.created,
        lastLogin: user.lastLogin,
        stats: user.stats
    };
    
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
    
    return { success: true, user: currentUser };
}

// Delete user account (synchronous, localStorage only)
function deleteUserAccount(email, password) {
    email = email.toLowerCase().trim();
    
    // Validate password first
    if (!password) {
        return { success: false, error: 'Введите пароль для подтверждения' };
    }
    
    // Get users
    const users = getAllUsers();
    
    // Find user
    const userIndex = users.findIndex(u => u.email === email);
    if (userIndex === -1) {
        return { success: false, error: 'Пользователь не найден' };
    }
    
    // Verify password
    if (!verifyPassword(password, users[userIndex].password)) {
        return { success: false, error: 'Неверный пароль' };
    }
    
    // Remove user
    users.splice(userIndex, 1);
    
    // Save updated users
    if (saveUsers(users)) {
        // Clear current user
        currentUser = null;
        localStorage.removeItem('currentUser');
        
        return { success: true, message: 'Аккаунт удален' };
    } else {
        return { success: false, error: 'Ошибка при удалении аккаунта' };
    }
}

// ==================== LOGIN HANDLER ====================

document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const email = document.getElementById('loginEmail').value.trim();
            const password = document.getElementById('loginPassword').value;
            const submitBtn = e.target.querySelector('button[type="submit"]');
            
            // Prevent multiple submissions
            if (submitBtn.disabled) return;
            submitBtn.disabled = true;
            const originalText = submitBtn.textContent;
            submitBtn.textContent = 'Загрузка...';
            
            // Validate email
            const emailValidation = isValidEmail(email);
            if (!emailValidation.valid) {
                showNotification(emailValidation.reason, 'error');
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
                return;
            }
            
            // Validate password
            if (!password || password.length < 4) {
                showNotification('Пароль должен содержать минимум 4 символа', 'error');
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
                return;
            }
            
            // Attempt login
            const result = loginUserFunc(email, password);
            
            if (result.success) {
                updateUserUI();
                closeAuthModal();
                showNotification('Добро пожаловать, ' + result.user.email + '!', 'success');
                e.target.reset();
            } else {
                showNotification(result.error || 'Ошибка при входе', 'error');
            }
            
            submitBtn.disabled = false;
            submitBtn.textContent = originalText;
        });
    }
    
    // ==================== REGISTER HANDLER ====================
    
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const email = document.getElementById('registerEmail').value.trim();
            const password = document.getElementById('registerPassword').value;
            const passwordConfirm = document.getElementById('registerPasswordConfirm').value;
            const submitBtn = e.target.querySelector('button[type="submit"]');
            
            // Prevent multiple submissions
            if (submitBtn.disabled) return;
            submitBtn.disabled = true;
            const originalText = submitBtn.textContent;
            submitBtn.textContent = 'Загрузка...';
            
            // Validate email
            const emailValidation = isValidEmail(email);
            if (!emailValidation.valid) {
                showNotification(emailValidation.reason, 'error');
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
                return;
            }
            
            // Validate passwords
            if (password !== passwordConfirm) {
                showNotification('Пароли не совпадают', 'error');
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
                return;
            }
            
            if (password.length < 4) {
                showNotification('Пароль должен содержать минимум 4 символа', 'error');
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
                return;
            }
            
            if (password.length > 100) {
                showNotification('Пароль слишком длинный', 'error');
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
                return;
            }
            
            // Create user
            const result = createUser(email, password);
            
            if (result.success) {
                showNotification('Регистрация успешна! Теперь войдите в аккаунт', 'success');
                switchAuthTab('login');
                document.getElementById('loginEmail').value = email;
                e.target.reset();
            } else {
                showNotification(result.error || 'Ошибка при регистрации', 'error');
            }
            
            submitBtn.disabled = false;
            submitBtn.textContent = originalText;
        });
    }
});

// ==================== LOGOUT HANDLER ====================

function logout() {
    const confirmation = confirm('Вы уверены, что хотите выйти?');
    if (confirmation) {
        currentUser = null;
        localStorage.removeItem('currentUser');
        updateUserUI();
        closeProfile();
        showNotification('Вы вышли из аккаунта', 'success');
        // Обновить страницу после выхода
        setTimeout(() => {
            location.reload();
        }, 500);
    }
}

// ==================== DELETE ACCOUNT ====================

function deleteAccount() {
    if (!currentUser) {
        showNotification('Вы не авторизованы', 'error');
        return;
    }
    
    const confirmation = confirm('Вы уверены, что хотите удалить аккаунт?\n\nЭто действие необратимо!');
    if (confirmation) {
        const passwordPrompt = prompt('Введите ваш пароль для подтверждения:');
        if (passwordPrompt) {
            const result = deleteUserAccount(currentUser.email, passwordPrompt);
            
            if (result.success) {
                updateUserUI();
                closeProfile();
                showNotification('Аккаунт успешно удален', 'success');
                // Обновить страницу после удаления
                setTimeout(() => {
                    location.reload();
                }, 500);
            } else {
                showNotification(result.error || 'Ошибка при удалении аккаунта', 'error');
            }
        }
    }
}
