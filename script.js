/**
 * =============================================
 * RUBRIC 1: UI FRAMEWORK
 * HabitFlow - Production Grade Habit Tracker
 * Custom JavaScript Module for All Interactions
 * =============================================
 */

// ============================================
// RUBRIC 4: VALIDATION FORMS - Authentication Module
// ============================================

const Utils = {
    escapeHTML(value) {
        return String(value ?? '').replace(/[&<>"']/g, (char) => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        }[char]));
    },

    isValidEmail(email) {
        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        return emailRegex.test(email);
    },

    toLocalDateKey(date = new Date()) {
        const localDate = new Date(date);
        const year = localDate.getFullYear();
        const month = String(localDate.getMonth() + 1).padStart(2, '0');
        const day = String(localDate.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    },

    fromLocalDateKey(dateKey) {
        const [year, month, day] = String(dateKey).split('-').map(Number);
        return new Date(year, month - 1, day);
    },

    clampNumber(value, min, max, fallback) {
        const number = Number.parseInt(value, 10);
        if (!Number.isFinite(number)) return fallback;
        return Math.min(Math.max(number, min), max);
    },

    safeHexColor(value, fallback = '#6366f1') {
        return /^#[0-9a-f]{6}$/i.test(String(value)) ? value : fallback;
    },

    safeIconClass(value, fallback = 'fas fa-check') {
        const icon = String(value || '').trim();
        return /^fas fa-[a-z0-9-]+$/i.test(icon) ? icon : fallback;
    }
};

const Auth = {
    isLoggedIn: false,
    
    init() {
        this.cacheDOM();
        if(!this.dom.modal) return;
        this.bindEvents();
        this.checkInitialState();
    },

    cacheDOM() {
        this.dom = {
            modal: document.getElementById('authModal'),
            tabsContainer: document.querySelector('.auth-tabs-container'),
            tabBtns: document.querySelectorAll('.auth-tab'),
            tabIndicator: document.getElementById('authTabIndicator'),
            forms: document.querySelectorAll('.auth-form-block'),
            loginForm: document.getElementById('newLoginForm'),
            registerForm: document.getElementById('newRegisterForm'),
            forgotForm: document.getElementById('newForgotForm'),
            showForgotBtn: document.getElementById('showForgotPasswordBtn'),
            backToLoginBtn: document.getElementById('backToLoginBtn'),
            pwdLinks: document.querySelectorAll('.password-toggle-btn'),
            
            // Registration references
            regPwd: document.getElementById('regPasswordInput'),
            regConfirm: document.getElementById('regConfirmPwdInput'),
            strengthBars: document.querySelectorAll('.s-bar'),
            strengthText: document.getElementById('pwdStrengthText'),
            rules: {
                len: document.getElementById('rule-len'),
                up: document.getElementById('rule-up'),
                low: document.getElementById('rule-low'),
                num: document.getElementById('rule-num'),
                sp: document.getElementById('rule-sp'),
            }
        };
    },

    bindEvents() {
        // Tab Switching
        this.dom.tabBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.switchTab(e.target.dataset.tab, e.target);
            });
        });

        // Form Toggling for Forgot Password
        if(this.dom.showForgotBtn) {
            this.dom.showForgotBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.showForm('forgot');
            });
        }
        if(this.dom.backToLoginBtn) {
            this.dom.backToLoginBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.switchTab('login', document.getElementById('tabLoginBtn'));
            });
        }

        // Form submissions - prevent default and stop propagation
        if(this.dom.loginForm) {
            this.dom.loginForm.addEventListener('submit', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.handleLogin(e);
            });
        }
        if(this.dom.registerForm) {
            this.dom.registerForm.addEventListener('submit', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.handleRegister(e);
            });
        }
        if(this.dom.forgotForm) {
            this.dom.forgotForm.addEventListener('submit', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.handleForgot(e);
            });
        }

        // Password visibility
        this.dom.pwdLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const wrapper = e.currentTarget.closest('.input-wrapper');
                const input = wrapper.querySelector('input');
                const icon = e.currentTarget.querySelector('i');
                if(input.type === 'password') {
                    input.type = 'text';
                    icon.classList.replace('fa-eye', 'fa-eye-slash');
                } else {
                    input.type = 'password';
                    icon.classList.replace('fa-eye-slash', 'fa-eye');
                }
            });
        });

        // Real-time password strength validation
        if(this.dom.regPwd) {
            this.dom.regPwd.addEventListener('input', () => this.checkPasswordStrength());
            this.dom.regPwd.addEventListener('focus', () => {
                const mod = document.getElementById('pwdStrengthModule');
                if(mod) mod.style.display = 'flex';
            });
            this.dom.regPwd.addEventListener('blur', () => {
                const mod = document.getElementById('pwdStrengthModule');
                if(!this.dom.regPwd.value && mod) mod.style.display = 'none';
            });
        }
        
        // Confirm password match validation
        if(this.dom.regConfirm) {
            this.dom.regConfirm.addEventListener('input', () => {
                const match = this.dom.regPwd.value === this.dom.regConfirm.value;
                if(this.dom.regConfirm.value.length > 0) {
                    FormValidator.setFieldState(this.dom.regConfirm, match, match ? '' : 'Passwords do not match');
                } else {
                    FormValidator.clearFieldState(this.dom.regConfirm);
                }
            });
        }
    },

    checkInitialState() {
        const user = Storage?.getData('user') || null;
        this.isLoggedIn = user?.isLoggedIn || false;
        if (user && user.isLoggedIn) {
            this.hideAuth();
            if(window.App && typeof window.App.init === 'function') window.App.init();
        } else {
            this.showAuth();
            // initialize tab styling indicator
            const activeBtn = Array.from(this.dom.tabBtns).find(btn => btn.classList.contains('active')) || this.dom.tabBtns[0];
            if(activeBtn) this.updateTabIndicator(activeBtn);
        }
    },

    hideAuth() {
        this.dom.modal.classList.remove('active');
        const container = document.querySelector('.app-container');
        if(container) container.style.display = 'flex';
        document.body.classList.add('app-ready');
    },

    showAuth() {
        this.dom.modal.classList.add('active');
        const container = document.querySelector('.app-container');
        if(container) container.style.display = 'none';
        document.body.classList.remove('app-ready');
    },

    switchTab(tabId, btn) {
        this.dom.tabBtns.forEach(b => b.classList.remove('active'));
        if(btn) btn.classList.add('active');
        this.updateTabIndicator(btn);
        this.showForm(tabId);
    },

    updateTabIndicator(btn) {
        if(!this.dom.tabIndicator || !btn) return;
        this.dom.tabIndicator.style.width = `${btn.offsetWidth}px`;
        this.dom.tabIndicator.style.left = `${btn.offsetLeft}px`;
    },

    showForm(formId) {
        this.dom.forms.forEach(f => f.classList.remove('active-form'));
        
        const formMap = {
            'login': this.dom.loginForm,
            'register': this.dom.registerForm,
            'forgot': this.dom.forgotForm
        };
        
        const target = formMap[formId];
        if(target) target.classList.add('active-form');

        if(formId === 'forgot') {
            if(this.dom.tabsContainer) {
                this.dom.tabsContainer.style.opacity = '0';
                this.dom.tabsContainer.style.pointerEvents = 'none';
            }
        } else {
            if(this.dom.tabsContainer) {
                this.dom.tabsContainer.style.opacity = '1';
                this.dom.tabsContainer.style.pointerEvents = 'auto';
            }
        }
    },

    checkPasswordStrength() {
        if(!this.dom.regPwd) return;
        const pwd = this.dom.regPwd.value;
        const requirements = {
            len: pwd.length >= 10,
            up: /[A-Z]/.test(pwd),
            low: /[a-z]/.test(pwd),
            num: /[0-9]/.test(pwd),
            sp: /[^A-Za-z0-9]/.test(pwd)
        };

        let strength = 0;
        for (const key in requirements) {
            if (requirements[key]) {
                strength++;
                this.dom.rules[key]?.classList.add('met');
                this.dom.rules[key]?.querySelector('i')?.classList.replace('fa-circle', 'fa-check-circle');
            } else {
                this.dom.rules[key]?.classList.remove('met');
                this.dom.rules[key]?.querySelector('i')?.classList.replace('fa-check-circle', 'fa-circle');
            }
        }

        // Adjust 5 rules to 4 segments
        const score = Math.min(4, Math.ceil((strength / 5) * 4));
        
        this.dom.strengthBars.forEach((bar, idx) => {
            bar.className = 's-bar';
            if (idx < score) {
                if (score === 1) bar.classList.add('active-weak');
                else if (score === 2) bar.classList.add('active-fair');
                else if (score === 3) bar.classList.add('active-good');
                else bar.classList.add('active-strong');
            }
        });

        const textMap = ['Weak', 'Weak', 'Fair', 'Good', 'Strong'];
        if(this.dom.strengthText) this.dom.strengthText.textContent = textMap[score];
    },

    handleLogin(e) {
        e.preventDefault();
        const emailInput = document.getElementById('loginEmailInput');
        const passInput = document.getElementById('loginPasswordInput');
        const email = emailInput.value.trim();
        const pass = passInput.value;

        let isValid = true;
        let errorMessages = [];

        // Validate email
        if (!email) {
            errorMessages.push('Email is required');
            FormValidator.setFieldState(emailInput, false, 'Email is required');
            isValid = false;
        } else if (!Utils.isValidEmail(email)) {
            errorMessages.push('Please enter a valid email address');
            FormValidator.setFieldState(emailInput, false, 'Please enter a valid email address');
            isValid = false;
        } else {
            FormValidator.setFieldState(emailInput, true, '');
        }

        // Validate password
        if (!pass) {
            errorMessages.push('Password is required');
            FormValidator.setFieldState(passInput, false, 'Password is required');
            isValid = false;
        } else if (pass.length < 6) {
            errorMessages.push('Password must be at least 6 characters');
            FormValidator.setFieldState(passInput, false, 'Password must be at least 6 characters');
            isValid = false;
        } else {
            FormValidator.setFieldState(passInput, true, '');
        }

        if (!isValid) {
            Toast.show(errorMessages[0], 'error');
            return;
        }

        // Check against registered users
        const registeredUsers = Storage.getData('registered_users') || [];
        const user = registeredUsers.find(u => u.email.toLowerCase() === email.toLowerCase());

        if (!user) {
            FormValidator.setFieldState(emailInput, false, 'No account found with this email');
            Toast.show('No account found with this email. Please register first.', 'error');
            return;
        }

        // Verify password
        if (user.password !== pass) {
            FormValidator.setFieldState(passInput, false, 'Incorrect password');
            Toast.show('Incorrect password. Please try again.', 'error');
            return;
        }

        const btn = this.dom.loginForm.querySelector('button[type="submit"]');
        const origText = btn.innerHTML;
        btn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Authenticating...';
        btn.disabled = true;

        setTimeout(() => {
            const userData = {
                id: user.id,
                name: user.name,
                email: user.email,
                isLoggedIn: true,
                joinDate: user.joinDate
            };

            Storage.saveData('user', userData);
            if (AppState) AppState.user = userData;
            Auth.isLoggedIn = true;
            
            Toast.show('Welcome back, ' + user.name + '!', 'success');
            setTimeout(() => {
                this.hideAuth();
                if(window.App && window.App.init) {
                    window.App.init();
                    if(window.HabitManager && window.HabitManager.loadHabits) {
                        window.HabitManager.loadHabits();
                        window.HabitManager.renderHabits();
                    }
                }
            }, 600);
            
            btn.innerHTML = origText;
            btn.disabled = false;
        }, 1200);
    },

    handleRegister(e) {
        e.preventDefault();
        const nameInput = document.getElementById('regNameInput');
        const emailInput = document.getElementById('regEmailInput');
        const passInput = this.dom.regPwd;
        const confirmInput = this.dom.regConfirm;
        const termsInput = document.getElementById('regTerms');
        
        const name = nameInput.value.trim();
        const email = emailInput.value.trim();
        const pass = passInput.value;
        const confirm = confirmInput.value;
        const terms = termsInput.checked;

        let isValid = true;
        let errorMessages = [];

        // Validate name
        if (!name) {
            errorMessages.push('Name is required');
            FormValidator.setFieldState(nameInput, false, 'Name is required');
            isValid = false;
        } else if (name.length < 2) {
            errorMessages.push('Name must be at least 2 characters');
            FormValidator.setFieldState(nameInput, false, 'Name must be at least 2 characters');
            isValid = false;
        } else if (!/^[a-zA-Z][a-zA-Z\s'.-]*$/.test(name)) {
            errorMessages.push('Name contains invalid characters');
            FormValidator.setFieldState(nameInput, false, 'Name contains invalid characters');
            isValid = false;
        } else {
            FormValidator.setFieldState(nameInput, true, '');
        }

        // Validate email
        if (!email) {
            errorMessages.push('Email is required');
            FormValidator.setFieldState(emailInput, false, 'Email is required');
            isValid = false;
        } else if (!Utils.isValidEmail(email)) {
            errorMessages.push('Please enter a valid email address');
            FormValidator.setFieldState(emailInput, false, 'Please enter a valid email address');
            isValid = false;
        } else {
            FormValidator.setFieldState(emailInput, true, '');
        }

        // Check password strength
        const pwdValid = this.dom.regPwd.value.length >= 8;
        if (!pass) {
            errorMessages.push('Password is required');
            FormValidator.setFieldState(passInput, false, 'Password is required');
            isValid = false;
        } else if (pass.length < 8) {
            errorMessages.push('Password must be at least 8 characters');
            FormValidator.setFieldState(passInput, false, 'Password must be at least 8 characters');
            isValid = false;
        } else if (!/[A-Z]/.test(pass) || !/[a-z]/.test(pass) || !/[0-9]/.test(pass)) {
            errorMessages.push('Password must contain uppercase, lowercase, and number');
            FormValidator.setFieldState(passInput, false, 'Password must contain uppercase, lowercase, and number');
            isValid = false;
        } else {
            FormValidator.setFieldState(passInput, true, '');
        }

        // Validate confirm password
        if (!confirm) {
            errorMessages.push('Please confirm your password');
            FormValidator.setFieldState(confirmInput, false, 'Please confirm your password');
            isValid = false;
        } else if (pass !== confirm) {
            errorMessages.push('Passwords do not match');
            FormValidator.setFieldState(confirmInput, false, 'Passwords do not match');
            isValid = false;
        } else {
            FormValidator.setFieldState(confirmInput, true, '');
        }

        // Validate terms
        if (!terms) {
            Toast.show('You must agree to the Terms & Privacy Policy', 'error');
            isValid = false;
        }

        if (!isValid) {
            Toast.show(errorMessages[0] || 'Please fix the errors', 'error');
            return;
        }

        // Check if user already exists
        const registeredUsers = Storage.getData('registered_users') || [];
        if (registeredUsers.find(u => u.email.toLowerCase() === email.toLowerCase())) {
            FormValidator.setFieldState(emailInput, false, 'An account with this email already exists');
            Toast.show('An account with this email already exists. Please login instead.', 'error');
            return;
        }

        const btn = this.dom.registerForm.querySelector('button[type="submit"]');
        const origText = btn.innerHTML;
        btn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Creating Account...';
        btn.disabled = true;

        setTimeout(() => {
            const user = {
                id: 'usr_' + Date.now().toString(36),
                name: name,
                email: email,
                password: pass, // In production, this should be hashed
                isLoggedIn: true,
                joinDate: new Date().toISOString()
            };

            // Add to registered users
            registeredUsers.push(user);
            Storage.saveData('registered_users', registeredUsers);

            // Also set as current user
            const userData = { ...user, isLoggedIn: true };
            delete userData.password;
            Storage.saveData('user', userData);
            if (AppState) AppState.user = userData;
            Auth.isLoggedIn = true;
            
            Toast.show('Account created successfully! Welcome to HabitFlow!', 'success');
            setTimeout(() => {
                this.hideAuth();
                if(window.App && window.App.init) {
                    window.App.init();
                    if(window.HabitManager && window.HabitManager.loadHabits) {
                        window.HabitManager.loadHabits();
                        window.HabitManager.renderHabits();
                    }
                }
            }, 600);
            
            btn.innerHTML = origText;
            btn.disabled = false;
        }, 1500);
    },

    handleForgot(e) {
        e.preventDefault();
        const email = document.getElementById('forgotEmailInput').value;
        
        if (!email) {
            Toast.show('Please enter your email address', 'error');
            return;
        }
        
        const btn = this.dom.forgotForm.querySelector('button[type="submit"]');
        const origText = btn.innerHTML;
        btn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Sending Link...';
        btn.disabled = true;
        
        setTimeout(() => {
            Toast.show('Reset link sent! Please check your inbox.', 'success');
            setTimeout(() => {
                this.switchTab('login', document.getElementById('tabLoginBtn'));
                btn.innerHTML = origText;
                btn.disabled = false;
                this.dom.forgotForm.reset();
            }, 1000);
        }, 1200);
    },

    logout() {
        const user = Storage.getData('user');
        if (user) {
            user.isLoggedIn = false;
            Storage.saveData('user', user);
        }
        
        Auth.isLoggedIn = false;
        document.body.classList.remove('app-ready');
        this.showAuth();
        
        // Reset forms
        if(this.dom.loginForm) this.dom.loginForm.reset();
        if(this.dom.registerForm) this.dom.registerForm.reset();
        
        Toast.show('Logged out successfully', 'info');
    }
};

const AppState = {
    habits: [],
    completions: {},
    pomodoroSessions: [],
    settings: {
        userName: '',
        dailyGoal: 5,
        theme: 'dark',
        accentColor: '#6366f1',
        cursorShape: 'square',
        habitReminders: true,
        pomodoroNotifications: true,
        dailySummary: false,
        pomodoroSettings: {
            workDuration: 25,
            shortBreakDuration: 5,
            longBreakDuration: 15,
            sessionsUntilLong: 4
        }
    },
    currentView: 'dashboard',
    editingHabitId: null,
    // Timer states for persistence
    timerStates: {
        pomodoro: {
            timeLeft: 25 * 60,
            totalTime: 25 * 60,
            isRunning: false,
            currentMode: 'work',
            currentSession: 1,
            completedSessions: 0
        },
        stopwatch: {
            elapsedTime: 0,
            isRunning: false,
            laps: []
        },
        timer: {
            totalTime: 0,
            timeLeft: 0,
            isRunning: false
        }
    }
};

// Local Storage Manager
const Storage = {
    KEY: 'habitflow_data',

    getData(key) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null;
        } catch { return null; }
    },

    saveData(key, value) {
        localStorage.setItem(key, JSON.stringify(value));
    },

    removeData(key) {
        localStorage.removeItem(key);
    },

    save() {
        const data = {
            habits: AppState.habits,
            completions: AppState.completions,
            pomodoroSessions: AppState.pomodoroSessions,
            settings: AppState.settings,
            timerStates: AppState.timerStates
        };
        localStorage.setItem(this.KEY, JSON.stringify(data));
    },

    load() {
        const data = localStorage.getItem(this.KEY);
        if (data) {
            try {
                const parsed = JSON.parse(data);
                AppState.habits = Array.isArray(parsed.habits) ? parsed.habits : [];
                AppState.completions = parsed.completions && typeof parsed.completions === 'object' ? parsed.completions : {};
                AppState.pomodoroSessions = Array.isArray(parsed.pomodoroSessions) ? parsed.pomodoroSessions : [];
                AppState.settings = { ...AppState.settings, ...(parsed.settings || {}) };
                // Load timer states if available
                if (parsed.timerStates && typeof parsed.timerStates === 'object') {
                    AppState.timerStates = { ...AppState.timerStates, ...parsed.timerStates };
                }
            } catch (error) {
                Toast.show('Saved habit data was unreadable. Starting with a clean workspace.', 'warning');
                localStorage.removeItem(this.KEY);
            }
        }
    },

    export() {
        const data = {
            habits: AppState.habits,
            completions: AppState.completions,
            pomodoroSessions: AppState.pomodoroSessions,
            settings: AppState.settings,
            exportDate: new Date().toISOString()
        };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `habitflow_backup_${Utils.toLocalDateKey()}.json`;
        a.click();
        URL.revokeObjectURL(url);
    },

    import(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                if (!data || typeof data !== 'object') throw new Error('Invalid backup');
                AppState.habits = Array.isArray(data.habits) ? data.habits : [];
                AppState.completions = data.completions && typeof data.completions === 'object' ? data.completions : {};
                AppState.pomodoroSessions = Array.isArray(data.pomodoroSessions) ? data.pomodoroSessions : [];
                AppState.settings = { ...AppState.settings, ...data.settings };
                this.save();
                App.refresh();
                Toast.show('Data imported successfully!', 'success');
            } catch (err) {
                Toast.show('Invalid file format', 'error');
            }
        };
        reader.readAsText(file);
    },

    clear() {
        if (confirm('Are you sure you want to clear all data? This cannot be undone.')) {
            localStorage.removeItem(this.KEY);
            AppState.habits = [];
            AppState.completions = {};
            AppState.pomodoroSessions = [];
            AppState.settings = {
                userName: '',
                dailyGoal: 5,
                theme: 'dark',
                accentColor: '#6366f1',
                cursorShape: 'square',
                habitReminders: true,
                pomodoroNotifications: true,
                dailySummary: false,
                pomodoroSettings: {
                    workDuration: 25,
                    shortBreakDuration: 5,
                    longBreakDuration: 15,
                    sessionsUntilLong: 4
                }
            };
            App.refresh();
            Toast.show('All data cleared', 'info');
        }
    }
};

// ============================================
// SOUND EFFECTS MODULE
// ============================================

const SoundEffects = {
    audioContext: null,
    
    getAudioContext() {
        if (!window.AudioContext && !window.webkitAudioContext) {
            return null;
        }
        if (!this.audioContext) {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }
        return this.audioContext;
    },

    playTone(frequency, duration, type = 'sine', volume = 0.3) {
        const ctx = this.getAudioContext();
        if (!ctx) return null;
        const oscillator = ctx.createOscillator();
        const gainNode = ctx.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);
        
        oscillator.frequency.value = frequency;
        oscillator.type = type;
        
        gainNode.gain.setValueAtTime(volume, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);
        
        oscillator.start(ctx.currentTime);
        oscillator.stop(ctx.currentTime + duration);
        
        return { oscillator, gainNode };
    },

    playChord(frequencies, duration, type = 'sine', volume = 0.2) {
        frequencies.forEach(freq => {
            this.playTone(freq, duration, type, volume);
        });
    },

    // Pomodoro work session completed - victory/triumphant sound
    playPomodoroComplete() {
        const ctx = this.getAudioContext();
        
        // Rising triumphant arpeggio
        setTimeout(() => this.playTone(523.25, 0.2, 'sine', 0.3), 0);    // C5
        setTimeout(() => this.playTone(659.25, 0.2, 'sine', 0.3), 100);  // E5
        setTimeout(() => this.playTone(783.99, 0.2, 'sine', 0.3), 200);  // G5
        setTimeout(() => this.playTone(1046.50, 0.4, 'sine', 0.35), 300); // C6
        
        // Add a pleasant harmonic
        setTimeout(() => this.playTone(523.25, 0.4, 'sine', 0.15), 300); // C5 harmony
    },

    // Break completed - energizing start sound
    playBreakComplete() {
        const ctx = this.getAudioContext();
        
        // Quick energizing double beep
        this.playTone(880, 0.15, 'sine', 0.25);
        setTimeout(() => this.playTone(1108.73, 0.3, 'sine', 0.3), 150); // A5#
    },

    // Timer completed - alarm notification
    playTimerComplete() {
        const ctx = this.getAudioContext();
        
        // Three-note alarm pattern
        const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
        
        notes.forEach((freq, i) => {
            setTimeout(() => {
                this.playTone(freq, 0.25, 'sine', 0.3);
                // Add harmonic
                this.playTone(freq * 2, 0.25, 'sine', 0.1);
            }, i * 200);
        });
        
        // Final chord
        setTimeout(() => {
            this.playChord([523.25, 659.25, 783.99], 0.5, 'sine', 0.2);
        }, 700);
    },

    // Stopwatch lap - subtle click
    playLap() {
        this.playTone(1200, 0.08, 'sine', 0.15);
    },

    // Button click feedback
    playClick() {
        this.playTone(800, 0.05, 'sine', 0.1);
    },

    // Success/completion chime
    playSuccess() {
        const ctx = this.getAudioContext();
        
        // Pleasant major chord arpeggio
        setTimeout(() => this.playTone(587.33, 0.15, 'sine', 0.25), 0);    // D5
        setTimeout(() => this.playTone(739.99, 0.15, 'sine', 0.25), 100);  // F#5
        setTimeout(() => this.playTone(880.00, 0.3, 'sine', 0.3), 200);    // A5
    }
};

// ============================================
// TOAST NOTIFICATIONS
// ============================================

const Toast = {
    show(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        if (!container) return;
        const toast = document.createElement('div');
        const safeType = ['success', 'error', 'warning', 'info'].includes(type) ? type : 'info';
        toast.className = `toast ${safeType}`;
        
        const icons = {
            success: 'fa-check-circle',
            error: 'fa-times-circle',
            warning: 'fa-exclamation-circle',
            info: 'fa-info-circle'
        };
        
        toast.innerHTML = `
            <i class="fas ${icons[safeType]} toast-icon"></i>
            <span class="toast-message">${Utils.escapeHTML(message)}</span>
            <button class="toast-close" onclick="this.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        `;
        
        container.appendChild(toast);
        
        setTimeout(() => {
            toast.remove();
        }, 5000);
    }
};

// ============================================
// RUBRIC 3: ANIMATED DESIGN - Custom Cursor Module
// ============================================

const CustomCursor = {
    cursor: null,
    shapeElement: null,
    currentShape: 'square',
    eventsBound: false,

    init() {
        this.cursor = document.getElementById('customCursor');
        if (!this.cursor) return;
        this.shapeElement = this.cursor.querySelector('.cursor-shape');
        if (!this.shapeElement) return;
        
        // Load saved cursor shape
        this.setShape(AppState.settings.cursorShape || 'square');
        
        // Bind events
        if (!this.eventsBound) {
            this.bindEvents();
            this.eventsBound = true;
        }
    },

    bindEvents() {
        document.addEventListener('mousemove', (e) => {
            this.move(e);
        });

        document.addEventListener('mousedown', () => {
            this.cursor.classList.add('clicking');
        });

        document.addEventListener('mouseup', () => {
            this.cursor.classList.remove('clicking');
        });

        // Hover effects for interactive elements
        const hoverSelectors = 'a, button, input, select, textarea, .nav-item, .habit-checkbox, .color-option, .icon-option, .cursor-btn, .filter-btn, .preset-btn, .mode-btn, .control-btn, .action-card, .habit-card, .streak-card, .day-checkbox, .color-btn';
        
        document.addEventListener('mouseover', (e) => {
            if (e.target.closest(hoverSelectors)) {
                this.cursor.classList.add('hovering');
            }
        });

        document.addEventListener('mouseout', (e) => {
            if (e.target.closest(hoverSelectors)) {
                this.cursor.classList.remove('hovering');
            }
        });

        // Cursor shape buttons in settings
        document.querySelectorAll('.cursor-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const shape = btn.dataset.shape;
                this.setShape(shape);
                
                // Save to settings
                AppState.settings.cursorShape = shape;
                Storage.save();
                
                // Update UI
                document.querySelectorAll('.cursor-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                
                Toast.show(`Cursor shape: ${shape}`, 'info');
            });
        });
    },

    move(e) {
        if (this.cursor) {
            this.cursor.style.left = e.clientX + 'px';
            this.cursor.style.top = e.clientY + 'px';
        }
    },

    setShape(shape) {
        this.currentShape = shape;
        
        // Remove all shape classes
        this.shapeElement.classList.remove('cursor-square', 'cursor-circle', 'cursor-cross', 'cursor-diamond');
        
        // Add new shape class
        this.shapeElement.classList.add(`cursor-${shape}`);
    }
};

// ============================================
// RUBRIC 4: VALIDATION FORMS - Form Validation Module
// ============================================

const FormValidator = {
    getErrorElement(input) {
        let error = input.closest('.form-group, .setting-row, .setting-item, .timer-input-container, .field-group, .input-group')?.querySelector(`#${input.id}Error`);
        if (!error) {
            error = document.createElement('span');
            error.className = 'field-error';
            error.id = `${input.id}Error`;
            error.setAttribute('aria-live', 'polite');
            // Insert AFTER the wrapping container (.field-wrap, .password-input-wrapper, or the input itself)
            const insertAfter = input.closest('.field-wrap, .password-input-wrapper, .input-wrapper') || input;
            insertAfter.insertAdjacentElement('afterend', error);
        }
        return error;
    },

    setFieldState(input, isValid, message = '') {
        if (!input) return isValid;
        input.classList.toggle('is-valid', !!isValid);
        input.classList.toggle('is-invalid', !isValid);
        input.setAttribute('aria-invalid', String(!isValid));

        const error = this.getErrorElement(input);
        error.textContent = message;
        error.style.display = message ? 'block' : 'none';
        return isValid;
    },

    clearFieldState(input) {
        if (!input) return;
        input.classList.remove('is-valid', 'is-invalid');
        input.removeAttribute('aria-invalid');
        const error = input.closest('.form-group, .setting-row, .setting-item, .timer-input-container, .field-group, .input-group')?.querySelector(`#${input.id}Error`);
        if (error) {
            error.textContent = '';
            error.style.display = 'none';
        }
    },

    validateTextInput(input, { min = 1, max = 80, pattern = null, label = 'Value', required = true } = {}) {
        const value = input.value.trim().replace(/\s+/g, ' ');
        input.value = value;

        if (!value && required) {
            return this.setFieldState(input, false, `${label} is required.`);
        }

        if (value && (value.length < min || value.length > max)) {
            return this.setFieldState(input, false, `${label} must be ${min}-${max} characters.`);
        }

        if (value && pattern && !pattern.test(value)) {
            return this.setFieldState(input, false, `${label} contains unsupported characters.`);
        }

        return this.setFieldState(input, true, '');
    },

    validateNumberInput(input, min, max, fallback, label) {
        const value = Utils.clampNumber(input.value, min, max, fallback);
        input.value = value;
        const isValid = Number.isFinite(value) && value >= min && value <= max;
        return this.setFieldState(input, isValid, isValid ? '' : `${label} must be between ${min} and ${max}.`);
    },

    validateHabitForm() {
        const nameInput = document.getElementById('habitName');
        const descriptionInput = document.getElementById('habitDescription');
        const name = nameInput.value.trim();
        const category = document.getElementById('habitCategory').value;
        
        if (!this.validateTextInput(nameInput, {
            min: 2,
            max: 60,
            pattern: /^[\w\s'.:,!?()&+-]+$/,
            label: 'Habit name'
        })) {
            Toast.show('Please fix the habit name', 'error');
            return false;
        }

        if (descriptionInput.value.trim() && !this.validateTextInput(descriptionInput, {
            min: 0,
            max: 180,
            pattern: /^[\w\s'.:,!?()&+-]*$/,
            label: 'Description',
            required: false
        })) {
            Toast.show('Please shorten or simplify the description', 'error');
            return false;
        }
        
        if (category === 'custom') {
            const checkedDays = document.querySelectorAll('input[name="days"]:checked');
            if (checkedDays.length === 0) {
                Toast.show('Please select at least one day', 'error');
                return false;
            }
        }
        
        return true;
    },

    validateTimerInput() {
        const hoursInput = document.getElementById('timerHours');
        const minutesInput = document.getElementById('timerMinutes');
        const secondsInput = document.getElementById('timerSeconds');
        const hours = Utils.clampNumber(hoursInput.value, 0, 23, 0);
        const minutes = Utils.clampNumber(minutesInput.value, 0, 59, 0);
        const seconds = Utils.clampNumber(secondsInput.value, 0, 59, 0);

        hoursInput.value = hours || '';
        minutesInput.value = minutes || '';
        secondsInput.value = seconds || '';
        
        const total = hours * 3600 + minutes * 60 + seconds;
        
        if (total === 0) {
            this.setFieldState(secondsInput, false, 'Set at least one hour, minute, or second.');
            Toast.show('Please set a time', 'error');
            return false;
        }

        [hoursInput, minutesInput, secondsInput].forEach(input => this.setFieldState(input, true, ''));
        
        return true;
    }
};

// ============================================
// HABIT MANAGEMENT
// ============================================

const HabitManager = {
    getTodayKey() {
        return Utils.toLocalDateKey();
    },

    getHabitKey(habitId, date) {
        return `${habitId}_${date}`;
    },

    isHabitDueToday(habit) {
        const today = new Date().getDay();
        
        switch (habit.category) {
            case 'daily':
                return true;
            case 'weekly':
                return today === 0;
            case 'custom':
                return habit.customDays && habit.customDays.includes(today);
            default:
                return true;
        }
    },

    getTodayHabits() {
        return AppState.habits.filter(habit => this.isHabitDueToday(habit));
    },

    getHabitStreak(habitId) {
        let streak = 0;
        const today = new Date();
        
        for (let i = 0; i < 365; i++) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            const dateKey = Utils.toLocalDateKey(date);
            const key = this.getHabitKey(habitId, dateKey);
            
            if (AppState.completions[key]) {
                streak++;
            } else if (i > 0) {
                break;
            }
        }
        
        return streak;
    },

    getBestStreak(habitId) {
        let bestStreak = 0;
        let currentStreak = 0;
        
        const dates = Object.keys(AppState.completions)
            .filter(key => key.startsWith(habitId + '_'))
            .map(key => key.split('_')[1])
            .sort();
        
        for (let i = 0; i < dates.length; i++) {
            if (i === 0) {
                currentStreak = 1;
            } else {
                const prevDate = new Date(dates[i - 1]);
                const currDate = new Date(dates[i]);
                const diffDays = Math.round((currDate - prevDate) / (1000 * 60 * 60 * 24));
                
                if (diffDays === 1) {
                    currentStreak++;
                } else {
                    currentStreak = 1;
                }
            }
            
            bestStreak = Math.max(bestStreak, currentStreak);
        }
        
        return bestStreak;
    },

    toggleCompletion(habitId) {
        const dateKey = this.getTodayKey();
        const key = this.getHabitKey(habitId, dateKey);
        
        if (AppState.completions[key]) {
            delete AppState.completions[key];
            Toast.show('Habit unmarked', 'info');
        } else {
            AppState.completions[key] = true;
            Toast.show('Habit completed!', 'success');
        }
        
        Storage.save();
        App.renderDashboard();
        App.renderHabits();
        this.updateStats();
    },

    addHabit(habitData) {
        const habit = {
            id: Date.now().toString(),
            name: habitData.name.trim(),
            description: (habitData.description || '').trim(),
            category: habitData.category,
            customDays: habitData.customDays || [],
            color: Utils.safeHexColor(habitData.color),
            icon: Utils.safeIconClass(habitData.icon),
            createdAt: new Date().toISOString()
        };
        
        AppState.habits.push(habit);
        Storage.save();
        App.renderDashboard();
        App.renderHabits();
        this.updateStats();
        Toast.show('Habit created!', 'success');
    },

    updateHabit(id, habitData) {
        const index = AppState.habits.findIndex(h => h.id === id);
        if (index !== -1) {
            AppState.habits[index] = {
                ...AppState.habits[index],
                ...habitData,
                name: habitData.name.trim(),
                description: (habitData.description || '').trim(),
                color: Utils.safeHexColor(habitData.color),
                icon: Utils.safeIconClass(habitData.icon)
            };
            Storage.save();
            App.renderDashboard();
            App.renderHabits();
            this.updateStats();
            Toast.show('Habit updated!', 'success');
        }
    },

    deleteHabit(id) {
        if (confirm('Are you sure you want to delete this habit?')) {
            AppState.habits = AppState.habits.filter(h => h.id !== id);
            
            // Remove completions for this habit
            Object.keys(AppState.completions).forEach(key => {
                if (key.startsWith(id + '_')) {
                    delete AppState.completions[key];
                }
            });
            
            Storage.save();
            App.renderDashboard();
            App.renderHabits();
            this.updateStats();
            Toast.show('Habit deleted', 'info');
        }
    },

    updateStats() {
        const todayKey = this.getTodayKey();
        const todayHabits = this.getTodayHabits();
        
        let completed = 0;
        todayHabits.forEach(habit => {
            const key = this.getHabitKey(habit.id, todayKey);
            if (AppState.completions[key]) completed++;
        });
        
        // Calculate global streak
        let globalStreak = 0;
        for (let i = 0; i < 365; i++) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const dateKey = Utils.toLocalDateKey(date);
            
            const dayHabits = AppState.habits.filter(h => this.isHabitDueForDate(h, dateKey));
            const completedToday = dayHabits.filter(h => {
                const key = this.getHabitKey(h.id, dateKey);
                return AppState.completions[key];
            }).length;
            
            if (dayHabits.length > 0 && completedToday === dayHabits.length) {
                globalStreak++;
            } else if (i > 0) {
                break;
            }
        }
        
        // Animate stat count-ups
        const animStat = (id, val) => {
            const el = document.getElementById(id);
            if (!el) return;
            if (typeof window.AnimateCountUp === 'function') {
                el.dataset.target = val;
                AnimateCountUp(el, val, 700);
            } else {
                el.textContent = val;
            }
        };

        animStat('todayCompleted', completed);
        animStat('totalHabits', AppState.habits.length);
        animStat('currentStreak', globalStreak);

        // Sidebar streak badge
        const gsEl = document.getElementById('globalStreak');
        if (gsEl) gsEl.textContent = globalStreak;

        // Best streak
        let bestStreak = 0;
        AppState.habits.forEach(habit => {
            const streak = this.getBestStreak(habit.id);
            bestStreak = Math.max(bestStreak, streak);
        });
        animStat('bestStreak', bestStreak);
    },

    isHabitDueForDate(habit, dateKey) {
        const date = Utils.fromLocalDateKey(dateKey);
        const day = date.getDay();
        
        switch (habit.category) {
            case 'daily':
                return true;
            case 'weekly':
                return day === 0;
            case 'custom':
                return habit.customDays && habit.customDays.includes(day);
            default:
                return true;
        }
    }
};

// ============================================
// RUBRIC 3: ANIMATED DESIGN - Pomodoro Timer
// ============================================

const PomodoroTimer = {
    timer: null,
    timeLeft: 25 * 60,
    totalTime: 25 * 60,
    isRunning: false,
    currentMode: 'work',
    currentSession: 1,
    completedSessions: 0,

    init() {
        // Load persisted state
        this.loadState();
        this.updateSettings();
        this.renderSessions();
        this.updateDisplay();
        this.updateRing();
        this.updateButtonStates();
    },

    loadState() {
        clearInterval(this.timer);
        const state = AppState.timerStates.pomodoro;
        this.timeLeft = state.timeLeft;
        this.totalTime = state.totalTime;
        const shouldResume = !!state.isRunning;
        this.isRunning = false;
        this.currentMode = state.currentMode || 'work';
        this.currentSession = state.currentSession || 1;
        this.completedSessions = state.completedSessions || 0;
        
        // Check if timer expired while page was closed
        if (this.timeLeft <= 0 && shouldResume) {
            this.isRunning = false;
            this.timeLeft = this.totalTime;
        } else if (shouldResume && this.timeLeft > 0) {
            this.start();
        }
    },

    saveState() {
        AppState.timerStates.pomodoro = {
            timeLeft: this.timeLeft,
            totalTime: this.totalTime,
            isRunning: this.isRunning,
            currentMode: this.currentMode,
            currentSession: this.currentSession,
            completedSessions: this.completedSessions
        };
        Storage.save();
    },

    updateButtonStates() {
        if (this.isRunning) {
            document.getElementById('pomodoroStart').style.display = 'none';
            document.getElementById('pomodoroPause').style.display = 'inline-flex';
        } else {
            document.getElementById('pomodoroStart').style.display = 'inline-flex';
            document.getElementById('pomodoroPause').style.display = 'none';
        }
    },

    updateSettings() {
        const settings = AppState.settings.pomodoroSettings;
        document.getElementById('workDuration').value = settings.workDuration;
        document.getElementById('shortBreakDuration').value = settings.shortBreakDuration;
        document.getElementById('longBreakDuration').value = settings.longBreakDuration;
        document.getElementById('sessionsUntilLong').value = settings.sessionsUntilLong;
        
        if (!this.totalTime) {
            this.setMode('work');
        }
    },

    setMode(mode) {
        this.currentMode = mode;
        const settings = AppState.settings.pomodoroSettings;
        
        const durations = {
            work: settings.workDuration * 60,
            shortBreak: settings.shortBreakDuration * 60,
            longBreak: settings.longBreakDuration * 60
        };
        
        this.totalTime = durations[mode];
        this.timeLeft = this.totalTime;
        this.isRunning = false;
        
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.mode === mode);
        });
        
        const labels = {
            work: 'Focus Time',
            shortBreak: 'Short Break',
            longBreak: 'Long Break'
        };
        
        document.getElementById('pomodoroLabel').textContent = labels[mode];
        this.updateDisplay();
        this.updateRing();
    },

    start() {
        if (this.isRunning) return;
        
        this.isRunning = true;
        this.timer = setInterval(() => {
            this.timeLeft--;
            this.updateDisplay();
            this.updateRing();
            this.saveState(); // Save state periodically
            
            if (this.timeLeft <= 0) {
                this.complete();
            }
        }, 1000);
        
        this.updateButtonStates();
        this.saveState();
    },

    pause() {
        this.isRunning = false;
        clearInterval(this.timer);
        
        this.updateButtonStates();
        this.saveState();
    },

    reset() {
        this.pause();
        this.timeLeft = this.totalTime;
        this.currentSession = 1;
        this.updateDisplay();
        this.updateRing();
        this.saveState();
    },

    complete() {
        this.pause();
        
        if (this.currentMode === 'work') {
            this.completedSessions++;
            
            // Save session
            const session = {
                date: new Date().toISOString(),
                duration: this.totalTime,
                mode: 'work'
            };
            AppState.pomodoroSessions.push(session);
            Storage.save();
            this.renderSessions();
            
            // Show notification
            if (AppState.settings.pomodoroNotifications) {
                this.playNotificationSound();
                Toast.show('Pomodoro completed! Time for a break.', 'success');
            }
            
            // Determine next mode
            const settings = AppState.settings.pomodoroSettings;
            if (this.completedSessions % settings.sessionsUntilLong === 0) {
                this.currentSession = settings.sessionsUntilLong;
                this.setMode('longBreak');
            } else {
                this.currentSession = (this.completedSessions % settings.sessionsUntilLong) + 1;
                this.setMode('shortBreak');
            }
            
            document.getElementById('completedSessions').textContent = this.completedSessions;
        } else {
            if (AppState.settings.pomodoroNotifications !== false) {
                SoundEffects.playBreakComplete();
            }
            Toast.show('Break over! Ready to focus?', 'info');
            this.setMode('work');
        }
    },

    playNotificationSound() {
        if (AppState.settings.pomodoroNotifications !== false) {
            SoundEffects.playPomodoroComplete();
        }
    },

    updateDisplay() {
        const minutes = Math.floor(this.timeLeft / 60);
        const seconds = this.timeLeft % 60;
        document.getElementById('pomodoroTime').textContent = 
            `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        
        const settings = AppState.settings.pomodoroSettings;
        document.getElementById('currentSession').textContent = this.currentSession;
        document.getElementById('totalSessions').textContent = settings.sessionsUntilLong;
        document.getElementById('completedSessions').textContent = this.completedSessions;
    },

    updateRing() {
        const progress = this.totalTime > 0 ? (this.totalTime - this.timeLeft) / this.totalTime : 0;
        const circumference = 2 * Math.PI * 150;
        const offset = circumference * (1 - progress);
        
        document.getElementById('pomodoroRing').style.strokeDashoffset = offset;
    },

    renderSessions() {
        const container = document.getElementById('pomodoroSessions');
        const today = Utils.toLocalDateKey();
        
        const todaySessions = AppState.pomodoroSessions.filter(s => 
            Utils.toLocalDateKey(new Date(s.date)) === today
        );
        
        if (todaySessions.length === 0) {
            container.innerHTML = '<p class="empty-state">No sessions completed yet</p>';
            return;
        }
        
        container.innerHTML = todaySessions.map((session, i) => {
            const time = new Date(session.date).toLocaleTimeString();
            return `<div class="lap-item"><span>Session ${i + 1}</span><span>${time}</span></div>`;
        }).join('');
    },

    saveSettings() {
        const workInput = document.getElementById('workDuration');
        const shortInput = document.getElementById('shortBreakDuration');
        const longInput = document.getElementById('longBreakDuration');
        const sessionsInput = document.getElementById('sessionsUntilLong');

        AppState.settings.pomodoroSettings = {
            workDuration: Utils.clampNumber(workInput.value, 1, 60, 25),
            shortBreakDuration: Utils.clampNumber(shortInput.value, 1, 30, 5),
            longBreakDuration: Utils.clampNumber(longInput.value, 1, 60, 15),
            sessionsUntilLong: Utils.clampNumber(sessionsInput.value, 1, 10, 4)
        };
        workInput.value = AppState.settings.pomodoroSettings.workDuration;
        shortInput.value = AppState.settings.pomodoroSettings.shortBreakDuration;
        longInput.value = AppState.settings.pomodoroSettings.longBreakDuration;
        sessionsInput.value = AppState.settings.pomodoroSettings.sessionsUntilLong;
        Storage.save();
        
        const settings = AppState.settings.pomodoroSettings;
        document.getElementById('totalSessions').textContent = settings.sessionsUntilLong;
        
        if (!this.isRunning) {
            this.setMode(this.currentMode);
        }
        
        Toast.show('Pomodoro settings saved', 'success');
    }
};

// ============================================
// RUBRIC 3: ANIMATED DESIGN - Stopwatch
// ============================================

const Stopwatch = {
    startTime: null,
    elapsedTime: 0,
    timer: null,
    isRunning: false,
    laps: [],

    init() {
        this.loadState();
        this.updateDisplay();
        this.renderLaps();
        this.updateButtonState();
    },

    loadState() {
        clearInterval(this.timer);
        const state = AppState.timerStates.stopwatch;
        this.elapsedTime = state.elapsedTime || 0;
        const shouldResume = !!state.isRunning;
        this.isRunning = false;
        this.laps = state.laps || [];
        
        if (shouldResume) {
            this.start();
        }
    },

    saveState() {
        AppState.timerStates.stopwatch = {
            elapsedTime: this.elapsedTime,
            isRunning: this.isRunning,
            laps: this.laps
        };
        Storage.save();
    },

    updateButtonState() {
        if (this.isRunning) {
            document.getElementById('stopwatchStart').innerHTML = '<i class="fas fa-pause"></i> Pause';
        } else if (this.elapsedTime > 0) {
            document.getElementById('stopwatchStart').innerHTML = '<i class="fas fa-play"></i> Resume';
        } else {
            document.getElementById('stopwatchStart').innerHTML = '<i class="fas fa-play"></i> Start';
        }
    },

    start() {
        if (this.isRunning) return;
        
        this.isRunning = true;
        this.startTime = Date.now() - this.elapsedTime;
        
        this.timer = setInterval(() => {
            this.elapsedTime = Date.now() - this.startTime;
            this.updateDisplay();
            this.saveState();
        }, 10);
        
        this.updateButtonState();
        this.saveState();
    },

    pause() {
        if (!this.isRunning) return;
        
        this.isRunning = false;
        clearInterval(this.timer);
        
        this.updateButtonState();
        this.saveState();
    },

    lap() {
        if (!this.isRunning) return;
        
        this.laps.push(this.elapsedTime);
        this.renderLaps();
        this.saveState();
        SoundEffects.playLap();
    },

    reset() {
        this.pause();
        this.elapsedTime = 0;
        this.laps = [];
        this.updateDisplay();
        this.renderLaps();
        
        document.getElementById('stopwatchStart').innerHTML = '<i class="fas fa-play"></i> Start';
        this.saveState();
    },

    updateDisplay() {
        const hours = Math.floor(this.elapsedTime / 3600000);
        const minutes = Math.floor((this.elapsedTime % 3600000) / 60000);
        const seconds = Math.floor((this.elapsedTime % 60000) / 1000);
        const centiseconds = Math.floor((this.elapsedTime % 1000) / 10);
        
        document.getElementById('stopwatchTime').textContent = 
            `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${centiseconds.toString().padStart(2, '0')}`;
        
        document.getElementById('lapCount').textContent = `Laps: ${this.laps.length}`;
    },

    renderLaps() {
        const container = document.getElementById('lapsList');
        
        if (this.laps.length === 0) {
            container.innerHTML = '<p class="empty-state">No laps recorded</p>';
            return;
        }
        
        container.innerHTML = this.laps.map((lap, i) => {
            const time = this.formatLapTime(lap);
            return `<div class="lap-item"><span>Lap ${i + 1}</span><span>${time}</span></div>`;
        }).join('');
    },

    formatLapTime(ms) {
        const minutes = Math.floor(ms / 60000);
        const seconds = Math.floor((ms % 60000) / 1000);
        const centiseconds = Math.floor((ms % 1000) / 10);
        
        return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${centiseconds.toString().padStart(2, '0')}`;
    }
};

// ============================================
// RUBRIC 3: ANIMATED DESIGN - Countdown Timer
// ============================================

const Timer = {
    totalTime: 0,
    timeLeft: 0,
    timer: null,
    isRunning: false,

    init() {
        this.loadState();
        this.updateDisplay();
        this.updateRing();
        this.updateButtonStates();
    },

    loadState() {
        clearInterval(this.timer);
        const state = AppState.timerStates.timer;
        this.totalTime = state.totalTime || 0;
        this.timeLeft = state.timeLeft || 0;
        const shouldResume = !!state.isRunning;
        this.isRunning = false;
        
        // Check if timer expired while page was closed
        if (this.timeLeft <= 0 && shouldResume) {
            this.isRunning = false;
            this.timeLeft = this.totalTime;
        }
        
        // Restore input values if there was a set time
        if (this.totalTime > 0) {
            const hours = Math.floor(this.totalTime / 3600);
            const minutes = Math.floor((this.totalTime % 3600) / 60);
            const seconds = this.totalTime % 60;
            document.getElementById('timerHours').value = hours;
            document.getElementById('timerMinutes').value = minutes;
            document.getElementById('timerSeconds').value = seconds;
        }
        
        if (shouldResume && this.timeLeft > 0) {
            this.start();
        }
    },

    saveState() {
        AppState.timerStates.timer = {
            totalTime: this.totalTime,
            timeLeft: this.timeLeft,
            isRunning: this.isRunning
        };
        Storage.save();
    },

    updateButtonStates() {
        if (this.isRunning) {
            document.getElementById('timerStart').style.display = 'none';
            document.getElementById('timerPause').style.display = 'inline-flex';
        } else {
            document.getElementById('timerStart').style.display = 'inline-flex';
            document.getElementById('timerPause').style.display = 'none';
        }
    },

    setTime(hours, minutes, seconds) {
        const safeHours = Utils.clampNumber(hours, 0, 23, 0);
        const safeMinutes = Utils.clampNumber(minutes, 0, 59, 0);
        const safeSeconds = Utils.clampNumber(seconds, 0, 59, 0);
        this.totalTime = safeHours * 3600 + safeMinutes * 60 + safeSeconds;
        this.timeLeft = this.totalTime;
        this.updateDisplay();
        this.updateRing();
        this.saveState();
    },

    start() {
        if (this.isRunning || this.timeLeft === 0) return;
        
        this.isRunning = true;
        
        this.timer = setInterval(() => {
            this.timeLeft--;
            this.updateDisplay();
            this.updateRing();
            this.saveState();
            
            if (this.timeLeft <= 0) {
                this.complete();
            }
        }, 1000);
        
        this.updateButtonStates();
        this.saveState();
    },

    pause() {
        this.isRunning = false;
        clearInterval(this.timer);
        
        this.updateButtonStates();
        this.saveState();
    },

    reset() {
        this.pause();
        this.timeLeft = this.totalTime;
        this.updateDisplay();
        this.updateRing();
        this.saveState();
    },

    complete() {
        this.pause();
        
        if (document.getElementById('alarmSound').checked) {
            this.playAlarmSound();
        }
        
        if (document.getElementById('vibration').checked && navigator.vibrate) {
            navigator.vibrate([200, 100, 200]);
        }
        
        Toast.show('Timer completed!', 'success');
        
        this.timeLeft = this.totalTime;
        this.updateDisplay();
        this.updateRing();
    },

    playAlarmSound() {
        SoundEffects.playTimerComplete();
    },

    updateDisplay() {
        const hours = Math.floor(this.timeLeft / 3600);
        const minutes = Math.floor((this.timeLeft % 3600) / 60);
        const seconds = this.timeLeft % 60;
        
        document.getElementById('timerDisplay').textContent = 
            `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    },

    updateRing() {
        const ring = document.getElementById('timerRing');
        if (this.totalTime === 0) {
            ring.style.strokeDashoffset = 2 * Math.PI * 150;
            return;
        }
        
        const progress = (this.totalTime - this.timeLeft) / this.totalTime;
        const circumference = 2 * Math.PI * 150;
        const offset = circumference * (1 - progress);
        
        ring.style.strokeDashoffset = offset;
    }
};

// ============================================
// RUBRIC 5: PRESENTATION - Analytics Module
// ============================================

const Analytics = {
    init() {
        this.renderAnalytics();
    },

    renderAnalytics() {
        const range = parseInt(document.getElementById('analyticsRange').value);
        const data = this.getRangeData(range);
        
        this.renderOverview(data);
        this.renderChart(data);
        this.renderHabitStats();
        this.renderCalendar(data);
    },

    getRangeData(days) {
        const data = {
            total: 0,
            days: []
        };
        
        const today = new Date();
        
        for (let i = 0; i < days; i++) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            const dateKey = Utils.toLocalDateKey(date);
            
            // Get habits due on this day
            const dueHabits = AppState.habits.filter(h => HabitManager.isHabitDueForDate(h, dateKey));
            const completed = dueHabits.filter(h => {
                const key = HabitManager.getHabitKey(h.id, dateKey);
                return AppState.completions[key];
            }).length;
            
            data.days.push({
                date: dateKey,
                due: dueHabits.length,
                completed: completed
            });
            
            data.total += completed;
        }
        
        return data;
    },

    renderOverview(data) {
        const range = parseInt(document.getElementById('analyticsRange').value);
        
        // Calculate completion rate
        const totalDue = data.days.reduce((sum, d) => sum + d.due, 0);
        const rate = totalDue > 0 ? Math.round((data.total / totalDue) * 100) : 0;
        
        document.getElementById('completionRate').textContent = `${rate}%`;
        document.getElementById('completionRateCircle').style.background = 
            `conic-gradient(var(--primary) ${rate * 3.6}deg, var(--glass-border) 0deg)`;
        
        document.getElementById('totalCompletions').textContent = data.total;
        
        const avgDaily = Math.round(data.total / range);
        document.getElementById('avgDaily').textContent = avgDaily;
        
        // Best day
        const bestDay = data.days.reduce((best, d) => 
            (!best || d.completed > best.completed) ? d : best, null);
        
        if (bestDay && bestDay.completed > 0) {
            const date = new Date(bestDay.date);
            document.getElementById('bestDay').textContent = 
                `${date.toLocaleDateString('en-US', { weekday: 'short' })} (${bestDay.completed})`;
        } else {
            document.getElementById('bestDay').textContent = '-';
        }
    },

    renderChart(data) {
        const canvas = document.getElementById('completionChart');
        const ctx = canvas.getContext('2d');
        
        // Set canvas size
        canvas.width = canvas.parentElement.offsetWidth;
        canvas.height = 280;
        
        const padding = 40;
        const chartWidth = canvas.width - padding * 2;
        const chartHeight = canvas.height - padding * 2;
        const chartData = [...data.days].reverse();
        
        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Draw axes
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1;
        
        // Y axis
        ctx.beginPath();
        ctx.moveTo(padding, padding);
        ctx.lineTo(padding, canvas.height - padding);
        ctx.stroke();
        
        // X axis
        ctx.beginPath();
        ctx.moveTo(padding, canvas.height - padding);
        ctx.lineTo(canvas.width - padding, canvas.height - padding);
        ctx.stroke();
        
        // Find max value
        const maxValue = Math.max(...chartData.map(d => d.due), 1);
        
        // Draw line
        ctx.strokeStyle = '#6366f1';
        ctx.lineWidth = 2;
        ctx.beginPath();
        
        const stepX = chartData.length > 1 ? chartWidth / (chartData.length - 1) : 0;
        
        chartData.forEach((d, i) => {
            const x = padding + i * stepX;
            const y = canvas.height - padding - (d.completed / maxValue) * chartHeight;
            
            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        });
        
        ctx.stroke();
        
        // Draw fill
        ctx.lineTo(padding + (chartData.length - 1) * stepX, canvas.height - padding);
        ctx.lineTo(padding, canvas.height - padding);
        ctx.closePath();
        
        const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
        gradient.addColorStop(0, 'rgba(99, 102, 241, 0.3)');
        gradient.addColorStop(1, 'rgba(99, 102, 241, 0)');
        ctx.fillStyle = gradient;
        ctx.fill();
        
        // Draw points
        ctx.fillStyle = '#6366f1';
        chartData.forEach((d, i) => {
            const x = padding + i * stepX;
            const y = canvas.height - padding - (d.completed / maxValue) * chartHeight;
            
            ctx.beginPath();
            ctx.arc(x, y, 4, 0, Math.PI * 2);
            ctx.fill();
        });
    },

    renderHabitStats() {
        const container = document.getElementById('habitStatsList');
        
        if (AppState.habits.length === 0) {
            container.innerHTML = '<p class="empty-state">No habits to analyze</p>';
            return;
        }
        
        const range = parseInt(document.getElementById('analyticsRange').value);
        const today = new Date();
        
        const habitStats = AppState.habits.map(habit => {
            let completed = 0;
            let possible = 0;
            
            for (let i = 0; i < range; i++) {
                const date = new Date(today);
                date.setDate(date.getDate() - i);
                const dateKey = Utils.toLocalDateKey(date);
                
                if (HabitManager.isHabitDueForDate(habit, dateKey)) {
                    possible++;
                    const key = HabitManager.getHabitKey(habit.id, dateKey);
                    if (AppState.completions[key]) {
                        completed++;
                    }
                }
            }
            
            return {
                habit,
                completed,
                possible,
                rate: possible > 0 ? Math.round((completed / possible) * 100) : 0
            };
        });
        
        container.innerHTML = habitStats.map(stat => `
            <div class="habit-stat-row">
                <div class="habit-stat-color" style="background: ${Utils.safeHexColor(stat.habit.color)}"></div>
                <span class="habit-stat-name">${Utils.escapeHTML(stat.habit.name)}</span>
                <div class="habit-stat-bar">
                    <div class="habit-stat-progress" style="width: ${stat.rate}%"></div>
                </div>
                <span class="habit-stat-value">${stat.completed}/${stat.possible}</span>
            </div>
        `).join('');
    },

    renderCalendar(data) {
        const container = document.getElementById('activityCalendar');
        const today = new Date();
        const currentMonth = today.getMonth();
        const currentYear = today.getFullYear();
        
        // Get first day of month
        const firstDay = new Date(currentYear, currentMonth, 1).getDay();
        const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
        
        // Create completion map
        const completionMap = {};
        data.days.forEach(d => {
            completionMap[d.date] = d.completed;
        });
        
        let html = '';
        
        // Day headers
        const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
        days.forEach(day => {
            html += `<div class="calendar-day" style="font-weight: 600;">${day}</div>`;
        });
        
        // Empty cells before first day
        for (let i = 0; i < firstDay; i++) {
            html += '<div class="calendar-day"></div>';
        }
        
        // Days of month
        for (let day = 1; day <= daysInMonth; day++) {
            const date = new Date(currentYear, currentMonth, day);
            const dateKey = Utils.toLocalDateKey(date);
            const completed = completionMap[dateKey] || 0;
            const isToday = dateKey === Utils.toLocalDateKey(today);
            const hasActivity = completed > 0;
            
            html += `<div class="calendar-day ${hasActivity ? 'has-activity' : ''} ${isToday ? 'today' : ''}" title="${date.toLocaleDateString()}: ${completed} completed">${day}</div>`;
        }
        
        container.innerHTML = html;
    }
};

// ============================================
// RUBRIC 2: RESPONSIVE WEB PAGE - UI Navigation
// ============================================

const Navigation = {
    switchView(viewName) {
        const currentView = document.querySelector('.view.active');
        const targetView = document.getElementById(viewName);
        
        if (!targetView || viewName === AppState.currentView) return;
        
        // Create transition overlay for extraordinary effect
        const overlay = document.createElement('div');
        overlay.className = 'view-transition-overlay';
        document.body.appendChild(overlay);
        
        // Add exit animation to current view
        if (currentView) {
            currentView.classList.remove('active');
            currentView.classList.add('exit');
            
            // Add dramatic exit effect
            currentView.style.setProperty('--exit-delay', '0ms');
        }
        
        // Add staggered entrance animation to new view
        setTimeout(() => {
            // Remove overlay
            overlay.remove();
            
            // Update nav items with stagger animation
            document.querySelectorAll('.nav-item').forEach((item, index) => {
                item.classList.toggle('active', item.dataset.view === viewName);
                item.style.animation = item.dataset.view === viewName ? 
                    `navItemSlide 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) ${index * 50}ms forwards` : 'none';
            });
            
            // Activate target view
            targetView.classList.add('active');
            
            // Add content reveal animation
            const contentElements = targetView.querySelectorAll('.view-header, .stats-grid, .dashboard-section, .glass-card');
            contentElements.forEach((el, index) => {
                el.style.opacity = '0';
                el.style.transform = 'translateY(30px) scale(0.95)';
                el.style.transition = `all 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) ${index * 80}ms`;
                setTimeout(() => {
                    el.style.opacity = '1';
                    el.style.transform = 'translateY(0) scale(1)';
                }, 100);
            });
            
            // Update current view state
            AppState.currentView = viewName;
            
            // Remove exit class from old view
            if (currentView) {
                currentView.classList.remove('exit');
            }
            
            // Initialize view-specific components
            if (viewName === 'analytics') {
                Analytics.init();
            }
            
            // Close mobile menu
            document.querySelector('.sidebar').classList.remove('open');
        }, 400);
    },

    init() {
        // Nav items
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', () => {
                this.switchView(item.dataset.view);
            });
        });
        
        // Quick actions
        document.querySelectorAll('.action-card').forEach(card => {
            card.addEventListener('click', () => {
                this.switchView(card.dataset.view);
            });
        });
        
        // Sidebar collapse button
        const sidebarCollapseBtn = document.getElementById('sidebarCollapseBtn');
        if (sidebarCollapseBtn) {
            sidebarCollapseBtn.addEventListener('click', () => {
                document.querySelector('.sidebar').classList.toggle('collapsed');
                const icon = sidebarCollapseBtn.querySelector('i');
                if (icon) {
                    icon.classList.toggle('fa-chevron-left');
                    icon.classList.toggle('fa-chevron-right');
                }
            });
        }
        
        // Mobile menu toggle
        const toggle = document.getElementById('mobileMenuToggle');
        if (!toggle) {
            const newToggle = document.createElement('button');
            newToggle.className = 'mobile-menu-toggle';
            newToggle.id = 'mobileMenuToggle';
            newToggle.innerHTML = '<i class="fas fa-bars"></i>';
            document.body.appendChild(newToggle);
            
            newToggle.addEventListener('click', () => {
                document.querySelector('.sidebar').classList.toggle('open');
            });
        } else {
            toggle.addEventListener('click', () => {
                document.querySelector('.sidebar').classList.toggle('open');
            });
        }
        
        // Close sidebar on outside click
        document.addEventListener('click', (e) => {
            const sidebar = document.querySelector('.sidebar');
            const toggle = document.getElementById('mobileMenuToggle');
            if (toggle && !sidebar.contains(e.target) && !toggle.contains(e.target)) {
                sidebar.classList.remove('open');
            }
        });
    }
};

// ============================================
// RUBRIC 4: VALIDATION FORMS - Modal & Form Handling
// ============================================

const Modal = {
    open() {
        document.getElementById('habitModal').classList.add('active');
        document.getElementById('modalTitle').textContent = 'Add New Habit';
        AppState.editingHabitId = null;
        this.resetForm();
    },

    openEdit(habitId) {
        const habit = AppState.habits.find(h => h.id === habitId);
        if (!habit) return;
        
        AppState.editingHabitId = habitId;
        document.getElementById('habitModal').classList.add('active');
        document.getElementById('modalTitle').textContent = 'Edit Habit';
        
        document.getElementById('habitName').value = habit.name;
        document.getElementById('habitDescription').value = habit.description || '';
        document.getElementById('habitCategory').value = habit.category;
        
        // Custom days
        if (habit.category === 'custom') {
            document.getElementById('customDaysGroup').style.display = 'block';
            document.querySelectorAll('input[name="days"]').forEach(checkbox => {
                checkbox.checked = habit.customDays && habit.customDays.includes(parseInt(checkbox.value));
            });
        } else {
            document.getElementById('customDaysGroup').style.display = 'none';
            document.querySelectorAll('input[name="days"]').forEach(checkbox => {
                checkbox.checked = false;
            });
        }
        
        // Color
        document.querySelectorAll('.color-option').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.color === habit.color);
        });
        document.getElementById('habitColor').value = habit.color;
        
        // Icon
        document.querySelectorAll('.icon-option').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.icon === habit.icon);
        });
        document.getElementById('habitIcon').value = habit.icon;
    },

    close() {
        document.getElementById('habitModal').classList.remove('active');
        this.resetForm();
    },

    resetForm() {
        document.getElementById('habitForm').reset();
        document.getElementById('customDaysGroup').style.display = 'none';
        
        document.querySelectorAll('.color-option').forEach((btn, i) => {
            btn.classList.toggle('active', i === 0);
        });
        document.getElementById('habitColor').value = '#6366f1';
        
        document.querySelectorAll('.icon-option').forEach((btn, i) => {
            btn.classList.toggle('active', i === 0);
        });
        document.getElementById('habitIcon').value = 'fas fa-check';
        
        AppState.editingHabitId = null;
    },

    save() {
        if (!FormValidator.validateHabitForm()) return;
        
        const habitData = {
            name: document.getElementById('habitName').value.trim(),
            description: document.getElementById('habitDescription').value.trim(),
            category: document.getElementById('habitCategory').value,
            customDays: Array.from(document.querySelectorAll('input[name="days"]:checked')).map(cb => parseInt(cb.value)),
            color: Utils.safeHexColor(document.getElementById('habitColor').value),
            icon: Utils.safeIconClass(document.getElementById('habitIcon').value)
        };
        
        if (AppState.editingHabitId) {
            HabitManager.updateHabit(AppState.editingHabitId, habitData);
        } else {
            HabitManager.addHabit(habitData);
        }
        
        this.close();
    },

    init() {
        // Open modal buttons
        document.getElementById('addHabitBtn').addEventListener('click', () => this.open());
        document.getElementById('newHabitBtn').addEventListener('click', () => this.open());
        
        // Close modal
        document.getElementById('closeModal').addEventListener('click', () => this.close());
        document.getElementById('cancelHabit').addEventListener('click', () => this.close());
        
        // Close on outside click
        document.getElementById('habitModal').addEventListener('click', (e) => {
            if (e.target.id === 'habitModal') this.close();
        });
        
        // Form submission
        document.getElementById('habitForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.save();
        });
        
        // Category change
        document.getElementById('habitCategory').addEventListener('change', (e) => {
            document.getElementById('customDaysGroup').style.display = 
                e.target.value === 'custom' ? 'block' : 'none';
        });
        
        // Color picker
        document.querySelectorAll('.color-option').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.color-option').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                document.getElementById('habitColor').value = btn.dataset.color;
            });
        });
        
        // Icon picker
        document.querySelectorAll('.icon-option').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.icon-option').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                document.getElementById('habitIcon').value = btn.dataset.icon;
            });
        });
    }
};

// ============================================
// SETTINGS
// ============================================

const Settings = {
    init() {
        this.loadSettings();
        this.bindEvents();
    },

    loadSettings() {
        const s = AppState.settings;
        
        document.getElementById('userName').value = s.userName || '';
        document.getElementById('dailyGoal').value = s.dailyGoal || 5;
        document.getElementById('themeSelect').value = s.theme || 'dark';
        document.getElementById('habitReminders').checked = s.habitReminders !== false;
        document.getElementById('pomodoroNotifications').checked = s.pomodoroNotifications !== false;
        document.getElementById('dailySummary').checked = s.dailySummary || false;
        
        // Accent color
        document.querySelectorAll('.color-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.color === s.accentColor);
        });
        
        // Cursor shape
        document.querySelectorAll('.cursor-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.shape === (s.cursorShape || 'square'));
        });
        
        this.applyTheme(s.theme);
        this.applyAccentColor(s.accentColor);
    },

    bindEvents() {
        // User name
        document.getElementById('userName').addEventListener('change', (e) => {
            if (!FormValidator.validateTextInput(e.target, {
                min: 2,
                max: 50,
                pattern: /^[a-zA-Z][a-zA-Z\s'.-]*$/,
                label: 'Name',
                required: false
            })) {
                Toast.show('Please enter a valid profile name', 'error');
                return;
            }
            AppState.settings.userName = e.target.value.trim();
            Storage.save();
        });

        // Daily goal
        document.getElementById('dailyGoal').addEventListener('change', (e) => {
            const value = Utils.clampNumber(e.target.value, 1, 20, 5);
            e.target.value = value;
            AppState.settings.dailyGoal = value;
            FormValidator.setFieldState(e.target, true, '');
            Storage.save();
        });

        // Theme
        document.getElementById('themeSelect').addEventListener('change', (e) => {
            AppState.settings.theme = e.target.value;
            this.applyTheme(e.target.value);
            Storage.save();
        });

        // Accent color
        document.querySelectorAll('.color-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.color-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                AppState.settings.accentColor = btn.dataset.color;
                this.applyAccentColor(btn.dataset.color);
                Storage.save();
            });
        });

        // Notifications
        document.getElementById('habitReminders').addEventListener('change', (e) => {
            AppState.settings.habitReminders = e.target.checked;
            Storage.save();
        });

        document.getElementById('pomodoroNotifications').addEventListener('change', (e) => {
            AppState.settings.pomodoroNotifications = e.target.checked;
            Storage.save();
        });

        document.getElementById('dailySummary').addEventListener('change', (e) => {
            AppState.settings.dailySummary = e.target.checked;
            Storage.save();
        });

        // Data management
        document.getElementById('exportData').addEventListener('click', () => {
            Storage.export();
            Toast.show('Data exported!', 'success');
        });

        document.getElementById('importData').addEventListener('click', () => {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = '.json';
            input.onchange = (e) => {
                if (e.target.files[0]) {
                    Storage.import(e.target.files[0]);
                }
            };
            input.click();
        });

        document.getElementById('clearData').addEventListener('click', () => {
            Storage.clear();
        });

        document.getElementById('logoutBtn').addEventListener('click', () => {
            Auth.logout();
        });
    },

    applyTheme(theme) {
        document.documentElement.setAttribute('data-theme-mode', theme);
        if (theme === 'auto') {
            const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
        } else {
            document.documentElement.setAttribute('data-theme', theme);
        }
    },

    applyAccentColor(color) {
        document.documentElement.style.setProperty('--primary', color);
    }
};

// ============================================
// KEYBOARD SHORTCUTS MODULE
// ============================================

const KeyboardShortcuts = {
    shortcuts: {
        // Pomodoro shortcuts
        'pomodoro_start': { key: 'p', modifiers: [], description: 'Start/Pause Pomodoro' },
        'pomodoro_reset': { key: 'r', modifiers: [], description: 'Reset Pomodoro' },
        'pomodoro_work': { key: '1', modifiers: [], description: 'Switch to Work mode' },
        'pomodoro_short': { key: '2', modifiers: [], description: 'Switch to Short Break' },
        'pomodoro_long': { key: '3', modifiers: [], description: 'Switch to Long Break' },
        
        // Stopwatch shortcuts
        'stopwatch_toggle': { key: 's', modifiers: ['ctrl'], description: 'Start/Pause Stopwatch' },
        'stopwatch_lap': { key: 'l', modifiers: [], description: 'Record Lap' },
        'stopwatch_reset': { key: 'k', modifiers: [], description: 'Reset Stopwatch' },
        
        // Timer shortcuts
        'timer_toggle': { key: 't', modifiers: [], description: 'Start/Pause Timer' },
        'timer_reset': { key: 'g', modifiers: [], description: 'Reset Timer' },
        
        // Timer presets
        'timer_5min': { key: '5', modifiers: [], description: 'Set Timer to 5 minutes' },
        'timer_10min': { key: '6', modifiers: [], description: 'Set Timer to 10 minutes' },
        'timer_15min': { key: '7', modifiers: [], description: 'Set Timer to 15 minutes' },
        'timer_30min': { key: '8', modifiers: [], description: 'Set Timer to 30 minutes' },
    },

    init() {
        document.addEventListener('keydown', (e) => this.handleKeydown(e));
        this.showHelp();
    },

    handleKeydown(e) {
        if (!Auth.isLoggedIn) {
            return;
        }

        // Ignore if user is typing in an input field
        const tag = e.target.tagName.toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select') {
            return;
        }

        // Ignore if modifier keys (except plain keys) are pressed
        const hasModifiers = e.ctrlKey || e.metaKey || e.altKey;
        
        // Handle shortcuts
        switch (e.key.toLowerCase()) {
            // Pomodoro: P to toggle, R to reset, 1/2/3 for modes
            case 'p':
                if (!hasModifiers) {
                    e.preventDefault();
                    if (PomodoroTimer.isRunning) {
                        PomodoroTimer.pause();
                    } else {
                        PomodoroTimer.start();
                    }
                    Toast.show('Pomodoro ' + (PomodoroTimer.isRunning ? 'started' : 'paused'), 'info');
                }
                break;
            case 'r':
                if (!hasModifiers) {
                    e.preventDefault();
                    PomodoroTimer.reset();
                    Toast.show('Pomodoro reset', 'info');
                }
                break;
            case '1':
                if (!hasModifiers) {
                    e.preventDefault();
                    PomodoroTimer.setMode('work');
                    Toast.show('Work mode', 'info');
                }
                break;
            case '2':
                if (!hasModifiers) {
                    e.preventDefault();
                    PomodoroTimer.setMode('shortBreak');
                    Toast.show('Short Break mode', 'info');
                }
                break;
            case '3':
                if (!hasModifiers) {
                    e.preventDefault();
                    PomodoroTimer.setMode('longBreak');
                    Toast.show('Long Break mode', 'info');
                }
                break;
            
            // Stopwatch: Ctrl+S to toggle, L for lap, K for reset
            case 's':
                if (e.ctrlKey) {
                    e.preventDefault();
                    if (Stopwatch.isRunning) {
                        Stopwatch.pause();
                    } else {
                        Stopwatch.start();
                    }
                    Toast.show('Stopwatch ' + (Stopwatch.isRunning ? 'started' : 'paused'), 'info');
                }
                break;
            case 'l':
                if (!hasModifiers) {
                    e.preventDefault();
                    if (Stopwatch.isRunning) {
                        Stopwatch.lap();
                        Toast.show('Lap recorded', 'info');
                    }
                }
                break;
            case 'k':
                if (!hasModifiers) {
                    e.preventDefault();
                    Stopwatch.reset();
                    Toast.show('Stopwatch reset', 'info');
                }
                break;
            
            // Timer: T to toggle, G to reset, 5-8 for presets
            case 't':
                if (!hasModifiers) {
                    e.preventDefault();
                    if (Timer.isRunning) {
                        Timer.pause();
                    } else {
                        Timer.start();
                    }
                    Toast.show('Timer ' + (Timer.isRunning ? 'started' : 'paused'), 'info');
                }
                break;
            case 'g':
                if (!hasModifiers) {
                    e.preventDefault();
                    Timer.reset();
                    Toast.show('Timer reset', 'info');
                }
                break;
            case '5':
                if (!hasModifiers) {
                    e.preventDefault();
                    Timer.setTime(0, 5, 0);
                    Toast.show('Timer: 5 minutes', 'info');
                }
                break;
            case '6':
                if (!hasModifiers) {
                    e.preventDefault();
                    Timer.setTime(0, 10, 0);
                    Toast.show('Timer: 10 minutes', 'info');
                }
                break;
            case '7':
                if (!hasModifiers) {
                    e.preventDefault();
                    Timer.setTime(0, 15, 0);
                    Toast.show('Timer: 15 minutes', 'info');
                }
                break;
            case '8':
                if (!hasModifiers) {
                    e.preventDefault();
                    Timer.setTime(0, 30, 0);
                    Toast.show('Timer: 30 minutes', 'info');
                }
                break;
            
            // Toggle help: ? or /
            case '?':
            case '/':
                if (!hasModifiers) {
                    e.preventDefault();
                    this.showHelp();
                }
                break;
        }
    },

    showHelp() {
        const helpText = `
            <div style="text-align: left; font-size: 0.9em;">
                <div style="margin-bottom: 12px; font-weight: 600; color: var(--primary);">⌨️ Keyboard Shortcuts</div>
                <div style="margin-bottom: 8px;"><strong>Pomodoro:</strong></div>
                <div style="color: var(--text-secondary); font-size: 0.85em; margin-left: 10px;">
                    P - Start/Pause | R - Reset | 1 - Work | 2 - Short Break | 3 - Long Break
                </div>
                <div style="margin: 8px 0;"><strong>Stopwatch:</strong></div>
                <div style="color: var(--text-secondary); font-size: 0.85em; margin-left: 10px;">
                    Ctrl+S - Start/Pause | L - Lap | K - Reset
                </div>
                <div style="margin: 8px 0;"><strong>Timer:</strong></div>
                <div style="color: var(--text-secondary); font-size: 0.85em; margin-left: 10px;">
                    T - Start/Pause | G - Reset | 5-8 - Presets (5/10/15/30 min)
                </div>
                <div style="margin-top: 12px; color: var(--text-secondary); font-size: 0.85em;">
                    Press ? or / to show this help
                </div>
            </div>
        `;
        
        // Create a modal-like toast
        const container = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = 'toast info';
        toast.style.maxWidth = '400px';
        toast.style.whiteSpace = 'normal';
        toast.innerHTML = helpText;
        
        const closeBtn = document.createElement('button');
        closeBtn.className = 'toast-close';
        closeBtn.innerHTML = '<i class="fas fa-times"></i>';
        closeBtn.onclick = () => toast.remove();
        toast.appendChild(closeBtn);
        
        container.appendChild(toast);
        
        setTimeout(() => {
            toast.remove();
        }, 8000);
    }
};

// ============================================
// Theme Toggle - UI Button
// ============================================

const ThemeToggle = {
    init() {
        this.toggleBtn = document.getElementById('themeToggle');
        
        if (this.toggleBtn) {
            this.updateIcon();
            this.toggleBtn.addEventListener('click', () => this.toggle());
        }
    },

    toggle() {
        const currentTheme = AppState.settings.theme || 'dark';
        let newTheme;
        
        if (currentTheme === 'dark') {
            newTheme = 'light';
        } else if (currentTheme === 'light') {
            newTheme = 'auto';
        } else {
            newTheme = 'dark';
        }
        
        AppState.settings.theme = newTheme;
        Settings.applyTheme(newTheme);
        Storage.save();
        
        this.updateIcon();
        Toast.show(`Theme: ${newTheme.charAt(0).toUpperCase() + newTheme.slice(1)}`, 'info');
    },

    updateIcon() {
        const theme = AppState.settings.theme || 'dark';
        if (this.toggleBtn) {
            this.toggleBtn.setAttribute('aria-label', `Theme: ${theme}`);
        }
    }
};

// ============================================
// MAIN APP
// ============================================

const App = {
    initialized: false,

    init() {
        if (this.initialized) {
            this.refresh();
            return;
        }
        this.initialized = true;
        Storage.load();
        this.setDate();
        this.setGreeting();
        this.updateUserInfo();
        this.renderDashboard();
        this.renderHabits();
        
        // Initialize custom cursor
        CustomCursor.init();
        
        Navigation.init();
        Modal.init();
        PomodoroTimer.init();
        Stopwatch.init();
        Timer.init();
        Settings.init();
        ThemeToggle.init();
        KeyboardShortcuts.init();
        
        this.bindPomodoroControls();
        this.bindStopwatchControls();
        this.bindTimerControls();
        this.bindAnalyticsControls();
        this.bindHabitFilters();
        
        HabitManager.updateStats();
        BeautyEnhancements.init();
    },

    refresh() {
        Storage.load();
        this.setDate();
        this.setGreeting();
        this.renderDashboard();
        this.renderHabits();
        Settings.loadSettings();
        PomodoroTimer.init();
        Stopwatch.init();
        Timer.init();
        HabitManager.updateStats();
        if (AppState.currentView === 'analytics') {
            Analytics.init();
        }
    },

    setDate() {
        const date = new Date();
        const options = { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        };
        document.getElementById('currentDate').textContent = date.toLocaleDateString('en-US', options);
    },

    setGreeting() {
        const hour = new Date().getHours();
        let greeting = 'Morning';
        
        if (hour >= 12 && hour < 17) {
            greeting = 'Afternoon';
        } else if (hour >= 17) {
            greeting = 'Evening';
        }
        
        document.getElementById('greeting').textContent = greeting;
    },

    updateUserInfo() {
        const user = Storage.getData('user');
        if (user) {
            const userName = user.name || user.email?.split('@')[0] || 'User';
            const userInitial = userName.charAt(0).toUpperCase();
            
            const userNameEl = document.getElementById('sidebarUserName');
            const userInitialEl = document.getElementById('userInitial');
            
            if (userNameEl) userNameEl.textContent = userName;
            if (userInitialEl) userInitialEl.textContent = userInitial;
            
            AppState.settings.userName = userName;
        }
    },

    renderDashboard() {
        const container = document.getElementById('todayHabitsList');
        const todayHabits = HabitManager.getTodayHabits();
        const todayKey = HabitManager.getTodayKey();
        
        if (todayHabits.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <p>No habits for today. Add a new habit to get started!</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = todayHabits.map(habit => {
            const key = HabitManager.getHabitKey(habit.id, todayKey);
            const isCompleted = !!AppState.completions[key];
            const streak = HabitManager.getHabitStreak(habit.id);
            const safeName = Utils.escapeHTML(habit.name);
            const safeDescription = Utils.escapeHTML(habit.description);
            const safeColor = Utils.safeHexColor(habit.color);
            
            return `
                <div class="habit-item ${isCompleted ? 'completed' : ''}">
                    <div class="habit-checkbox ${isCompleted ? 'checked' : ''}" 
                         onclick="HabitManager.toggleCompletion('${habit.id}')">
                        ${isCompleted ? '<i class="fas fa-check"></i>' : ''}
                    </div>
                    <div class="habit-color" style="background: ${safeColor}"></div>
                    <div class="habit-details">
                        <div class="habit-name">${safeName}</div>
                        ${safeDescription ? `<div class="habit-desc">${safeDescription}</div>` : ''}
                    </div>
                    ${streak > 0 ? `
                        <div class="habit-streak">
                            <i class="fas fa-fire"></i> ${streak}
                        </div>
                    ` : ''}
                </div>
            `;
        }).join('');
    },

    renderHabits(filter = 'all') {
        const container = document.getElementById('allHabitsGrid');
        
        let filteredHabits = AppState.habits;
        const todayKey = HabitManager.getTodayKey();
        
        if (filter === 'completed') {
            filteredHabits = AppState.habits.filter(habit => {
                const key = HabitManager.getHabitKey(habit.id, todayKey);
                return AppState.completions[key];
            });
        } else if (filter !== 'all') {
            filteredHabits = AppState.habits.filter(h => h.category === filter);
        }
        
        if (filteredHabits.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <p>No habits found. Create your first habit!</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = filteredHabits.map(habit => {
            const streak = HabitManager.getHabitStreak(habit.id);
            const bestStreak = HabitManager.getBestStreak(habit.id);
            const safeName = Utils.escapeHTML(habit.name);
            const safeDescription = Utils.escapeHTML(habit.description || habit.category);
            const safeColor = Utils.safeHexColor(habit.color);
            const safeIcon = Utils.safeIconClass(habit.icon);
            
            return `
                <div class="habit-card glass-card">
                    <div class="habit-card-actions">
                        <button class="habit-action-btn" onclick="Modal.openEdit('${habit.id}')">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="habit-action-btn delete" onclick="HabitManager.deleteHabit('${habit.id}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                    <div class="habit-card-header">
                        <div class="habit-card-icon" style="background: ${safeColor}">
                            <i class="${safeIcon}"></i>
                        </div>
                        <div class="habit-card-info">
                            <h3>${safeName}</h3>
                            <p>${safeDescription}</p>
                        </div>
                    </div>
                    <div class="habit-card-stats">
                        <div class="habit-stat">
                            <span class="habit-stat-value">${streak}</span>
                            <span class="habit-stat-label">Current Streak</span>
                        </div>
                        <div class="habit-stat">
                            <span class="habit-stat-value">${bestStreak}</span>
                            <span class="habit-stat-label">Best Streak</span>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    },

    bindPomodoroControls() {
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                PomodoroTimer.setMode(btn.dataset.mode);
            });
        });

        document.getElementById('pomodoroStart').addEventListener('click', () => PomodoroTimer.start());
        document.getElementById('pomodoroPause').addEventListener('click', () => PomodoroTimer.pause());
        document.getElementById('pomodoroReset').addEventListener('click', () => PomodoroTimer.reset());

        // Save settings on change
        const pomodoroLimits = {
            workDuration: [1, 60, 25, 'Work duration'],
            shortBreakDuration: [1, 30, 5, 'Short break'],
            longBreakDuration: [1, 60, 15, 'Long break'],
            sessionsUntilLong: [1, 10, 4, 'Sessions']
        };
        Object.entries(pomodoroLimits).forEach(([id, [min, max, fallback, label]]) => {
            const input = document.getElementById(id);
            input.addEventListener('change', () => {
                FormValidator.validateNumberInput(input, min, max, fallback, label);
                PomodoroTimer.saveSettings();
            });
        });
    },

    bindStopwatchControls() {
        document.getElementById('stopwatchStart').addEventListener('click', () => {
            if (Stopwatch.isRunning) {
                Stopwatch.pause();
            } else {
                Stopwatch.start();
            }
        });

        document.getElementById('stopwatchLap').addEventListener('click', () => Stopwatch.lap());
        document.getElementById('stopwatchReset').addEventListener('click', () => Stopwatch.reset());
    },

    bindTimerControls() {
        // Preset buttons
        document.querySelectorAll('.preset-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const minutes = parseInt(btn.dataset.minutes);
                Timer.setTime(0, minutes, 0);
            });
        });

        // Manual time input handling - update display when user types
        const timerLimits = {
            timerHours: [0, 23],
            timerMinutes: [0, 59],
            timerSeconds: [0, 59]
        };

        Object.keys(timerLimits).forEach(id => {
            const input = document.getElementById(id);
            input.addEventListener('input', () => {
                const [min, max] = timerLimits[id];
                if (input.value !== '') {
                    input.value = Utils.clampNumber(input.value, min, max, min);
                }
                const hours = Utils.clampNumber(document.getElementById('timerHours').value, 0, 23, 0);
                const minutes = Utils.clampNumber(document.getElementById('timerMinutes').value, 0, 59, 0);
                const seconds = Utils.clampNumber(document.getElementById('timerSeconds').value, 0, 59, 0);
                const totalSeconds = hours * 3600 + minutes * 60 + seconds;
                
                if (totalSeconds > 0 && !Timer.isRunning) {
                    Timer.totalTime = totalSeconds;
                    Timer.timeLeft = totalSeconds;
                    Timer.updateDisplay();
                    Timer.updateRing();
                }
            });
        });

        document.getElementById('timerStart').addEventListener('click', () => {
            if (!Timer.isRunning) {
                if (Timer.totalTime === 0 || Timer.timeLeft === Timer.totalTime) {
                    if (!FormValidator.validateTimerInput()) return;
                    const hours = Utils.clampNumber(document.getElementById('timerHours').value, 0, 23, 0);
                    const minutes = Utils.clampNumber(document.getElementById('timerMinutes').value, 0, 59, 0);
                    const seconds = Utils.clampNumber(document.getElementById('timerSeconds').value, 0, 59, 0);
                    Timer.setTime(hours, minutes, seconds);
                }
            }
            Timer.start();
        });

        document.getElementById('timerPause').addEventListener('click', () => Timer.pause());
        document.getElementById('timerReset').addEventListener('click', () => Timer.reset());
    },

    bindAnalyticsControls() {
        document.getElementById('analyticsRange').addEventListener('change', () => {
            Analytics.renderAnalytics();
        });
    },

    bindHabitFilters() {
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.renderHabits(btn.dataset.filter);
            });
        });
    }
};

// Make functions available globally
window.HabitManager = HabitManager;
window.Modal = Modal;
window.Toast = Toast;
window.Auth = Auth;
window.App = App;



// ============================================
// EXTRA BEAUTY ENHANCEMENTS - Sparkles & More - PRO ENHANCED
// ============================================

const BeautyEnhancements = {
    init() {
        this.createSparkles();
        this.enhanceCards();
        this.addHoverEffects();
        this.initMouseTrackingGlow();
    },

    initMouseTrackingGlow() {
        // Add mouse tracking for card glow effects
        const cards = document.querySelectorAll('.stat-card, .glass-card, .habit-card');
        
        cards.forEach(card => {
            card.addEventListener('mousemove', (e) => {
                const rect = card.getBoundingClientRect();
                const x = ((e.clientX - rect.left) / rect.width) * 100;
                const y = ((e.clientY - rect.top) / rect.height) * 100;
                card.style.setProperty('--mouse-x', `${x}%`);
                card.style.setProperty('--mouse-y', `${y}%`);
            });
        });
    },

    createSparkles() {
        const container = document.getElementById('sparkles');
        if (!container) return;
        
        for (let i = 0; i < 20; i++) {
            const sparkle = document.createElement('div');
            sparkle.className = 'sparkle';
            sparkle.style.left = Math.random() * 100 + '%';
            sparkle.style.top = Math.random() * 100 + '%';
            sparkle.style.animationDelay = Math.random() * 3 + 's';
            sparkle.style.animationDuration = (2 + Math.random() * 2) + 's';
            container.appendChild(sparkle);
        }
    },

    enhanceCards() {
        // Add shimmer effect to important cards
        const statCards = document.querySelectorAll('.stat-card');
        statCards.forEach((card, index) => {
            card.classList.add('shimmer-card');
            card.style.animationDelay = (index * 0.1) + 's';
        });

        // Add breathing glow to streak card
        const streakCard = document.querySelector('.streak-card');
        if (streakCard) {
            streakCard.classList.add('breathing-glow');
        }
    },

    addHoverEffects() {
        // Add ripple effect to buttons
        document.querySelectorAll('.btn, .control-btn, .nav-item').forEach(element => {
            element.addEventListener('click', function(e) {
                const ripple = document.createElement('span');
                ripple.className = 'ripple';
                
                const rect = this.getBoundingClientRect();
                const size = Math.max(rect.width, rect.height);
                
                ripple.style.width = ripple.style.height = size + 'px';
                ripple.style.left = (e.clientX - rect.left - size / 2) + 'px';
                ripple.style.top = (e.clientY - rect.top - size / 2) + 'px';
                
                this.appendChild(ripple);
                
                setTimeout(() => ripple.remove(), 600);
            });
        });
    }
};

// ── Count-up animation helper (GLOBAL SCOPE) ──
window.AnimateCountUp = function(el, target, duration = 1000) {
    if (!el) return;
    const start = performance.now();
    const run = (now) => {
        const pct = Math.min((now - start) / duration, 1);
        const ease = 1 - Math.pow(1 - pct, 3);
        el.textContent = Math.round(ease * target);
        if (pct < 1) requestAnimationFrame(run);
    };
    requestAnimationFrame(run);
};

// ============================================
// INITIALIZE APP AFTER DOM IS READY
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    Auth.init();

    // ── Floating background particles ──
    (() => {
        const container = document.getElementById('particles');
        if (!container) return;
        const colors = ['#7c3aed', '#ec4899', '#06b6d4', '#10b981', '#f59e0b'];
        for (let i = 0; i < 35; i++) {
            const p = document.createElement('div');
            p.className = 'particle';
            p.style.cssText = `
                left:${Math.random()*100}%;
                width:${2 + Math.random()*4}px;
                height:${2 + Math.random()*4}px;
                background:${colors[Math.floor(Math.random()*colors.length)]};
                opacity:${.15 + Math.random()*.35};
                animation-delay:${Math.random()*25}s;
                animation-duration:${18 + Math.random()*20}s;
            `;
            container.appendChild(p);
        }
    })();

    // ── Pill tab slider initial position ──
    (() => {
        const activeTab = document.querySelector('.auth-tab.active');
        const slider    = document.getElementById('authTabSlider');
        if (activeTab && slider) {
            slider.style.width     = activeTab.offsetWidth + 'px';
            slider.style.transform = `translateX(${activeTab.offsetLeft - 4}px)`;
        }
    })();

    // ── Scroll-reveal observer ──
    const revealObserver = new IntersectionObserver(
        (entries) => entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('revealed'); revealObserver.unobserve(e.target); } }),
        { threshold: 0.12 }
    );
    document.querySelectorAll('.reveal-on-scroll').forEach(el => revealObserver.observe(el));

    // ── Mobile bottom-nav sync ──
    document.querySelectorAll('.mbn-item[data-view]').forEach(btn => {
        btn.addEventListener('click', () => {
            const view = btn.dataset.view;
            // reuse the existing nav-item logic
            const matchingNav = document.querySelector(`.nav-item[data-view="${view}"]`);
            if (matchingNav) matchingNav.click();
            // update bottom-nav active state
            document.querySelectorAll('.mbn-item').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        });
    });

    // Keep mobile bottom-nav in sync when sidebar items are clicked
    document.querySelectorAll('.nav-item[data-view]').forEach(btn => {
        btn.addEventListener('click', () => {
            const view = btn.dataset.view;
            document.querySelectorAll('.mbn-item').forEach(b => b.classList.remove('active'));
            const mbn = document.querySelector(`.mbn-item[data-view="${view}"]`);
            if (mbn) mbn.classList.add('active');
        });
    });

    // ── Ripple effect on all buttons ──
    document.addEventListener('click', function(e) {
        const btn = e.target.closest('.btn, .control-btn, .nav-item, .action-card');
        if (!btn) return;
        const ripple = document.createElement('span');
        ripple.className = 'btn-ripple';
        const rect = btn.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        ripple.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - rect.left - size/2}px;top:${e.clientY - rect.top - size/2}px`;
        btn.appendChild(ripple);
        setTimeout(() => ripple.remove(), 700);
    });

    // ── Mobile menu overlay close on outside tap ──
    document.addEventListener('click', (e) => {
        const sidebar = document.getElementById('sidebar');
        const toggle  = document.getElementById('mobileMenuToggle');
        if (sidebar && sidebar.classList.contains('open') && !sidebar.contains(e.target) && e.target !== toggle && !toggle.contains(e.target)) {
            sidebar.classList.remove('open');
        }
    });

    // ── Grid overlay (subtle dot grid behind content) ──
    const grid = document.createElement('div');
    grid.className = 'grid-overlay';
    document.body.appendChild(grid);
});
