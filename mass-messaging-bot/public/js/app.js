class MassMessagingDashboard {
    constructor() {
        this.token = localStorage.getItem('token');
        this.serverInfo = null;
        this.isMessaging = false;
        
        this.init();
    }

    async init() {
        if (this.token) {
            try {
                await this.loadServerInfo();
                this.showDashboard();
                this.startPolling();
            } catch (error) {
                this.logout();
            }
        } else {
            this.showLogin();
        }
        
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Login form
        document.getElementById('loginForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleLogin();
        });

        // Logout button
        document.getElementById('logoutBtn').addEventListener('click', () => {
            this.logout();
        });

        // Message form
        document.getElementById('messageForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.startMessaging();
        });

        // Stop button
        document.getElementById('stopBtn').addEventListener('click', () => {
            this.stopMessaging();
        });
    }

    async handleLogin() {
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        const errorDiv = document.getElementById('loginError');

        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ username, password }),
            });

            const data = await response.json();

            if (response.ok) {
                this.token = data.token;
                localStorage.setItem('token', this.token);
                await this.loadServerInfo();
                this.showDashboard();
                this.startPolling();
            } else {
                errorDiv.textContent = data.error;
                errorDiv.classList.remove('hidden');
            }
        } catch (error) {
            errorDiv.textContent = 'Connection failed. Please try again.';
            errorDiv.classList.remove('hidden');
        }
    }

    async loadServerInfo() {
        const response = await fetch('/api/server-info', {
            headers: {
                'Authorization': `Bearer ${this.token}`,
            },
        });

        if (!response.ok) {
            throw new Error('Failed to load server info');
        }

        this.serverInfo = await response.json();
        this.updateServerDisplay();
        this.loadRoles();
    }

    updateServerDisplay() {
        document.getElementById('serverName').textContent = `${this.serverInfo.name} (${this.serverInfo.memberCount} members)`;
        document.getElementById('totalMembers').textContent = this.serverInfo.memberCount;
    }

    loadRoles() {
        const roleSelector = document.getElementById('roleSelector');
        roleSelector.innerHTML = '';

        this.serverInfo.roles.forEach(role => {
            if (role.name === '@everyone') return; // Skip @everyone role

            const div = document.createElement('div');
            div.className = 'flex items-center space-x-2';
            div.innerHTML = `
                <input type="checkbox" id="role-${role.id}" value="${role.id}" class="role-checkbox">
                <label for="role-${role.id}" class="text-sm flex items-center">
                    <span class="w-4 h-4 rounded-full mr-2" style="background-color: #${role.color.toString(16).padStart(6, '0')}"></span>
                    ${role.name} (${role.memberCount} members)
                </label>
            `;
            roleSelector.appendChild(div);
        });
    }

    async startMessaging() {
        const message = document.getElementById('messageContent').value.trim();
        const includeNoRole = document.getElementById('includeNoRole').checked;
        const delay = parseInt(document.getElementById('messageDelay').value);

        if (!message) {
            this.addLog('❌ Please enter a message', 'error');
            return;
        }

        const selectedRoles = Array.from(document.querySelectorAll('.role-checkbox:checked'))
            .map(checkbox => checkbox.value);

        if (selectedRoles.length === 0 && !includeNoRole) {
            this.addLog('❌ Please select at least one role or include members with no roles', 'error');
            return;
        }

        try {
            const response = await fetch('/api/messaging/start', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.token}`,
                },
                body: JSON.stringify({
                    message,
                    targetRoles: selectedRoles,
                    includeNoRole,
                    delay
                }),
            });

            const data = await response.json();

            if (response.ok) {
                this.addLog(`✅ ${data.message}`, 'success');
                this.updateControls(true);
            } else {
                this.addLog(`❌ ${data.error}`, 'error');
            }
        } catch (error) {
            this.addLog('❌ Failed to start messaging', 'error');
        }
    }

    async stopMessaging() {
        try {
            const response = await fetch('/api/messaging/stop', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.token}`,
                },
            });

            if (response.ok) {
                this.addLog('🛑 Messaging stopped', 'warning');
                this.updateControls(false);
            }
        } catch (error) {
            this.addLog('❌ Failed to stop messaging', 'error');
        }
    }

    async updateStats() {
        try {
            const response = await fetch('/api/messaging/stats', {
                headers: {
                    'Authorization': `Bearer ${this.token}`,
                },
            });

            if (response.ok) {
                const stats = await response.json();
                this.isMessaging = stats.isMessaging;
                
                document.getElementById('messagesSent').textContent = stats.stats.sent;
                document.getElementById('messagesFailed').textContent = stats.stats.failed;
                document.getElementById('messagingStatus').textContent = stats.isMessaging ? 'Active' : 'Idle';
                document.getElementById('messagingStatus').className = stats.isMessaging ? 'text-lg font-bold text-green-400' : 'text-lg font-bold text-gray-400';

                // Update progress
                if (stats.stats.total > 0) {
                    const progress = (stats.stats.sent + stats.stats.failed) / stats.stats.total * 100;
                    document.getElementById('progressBar').style.width = `${progress}%`;
                    document.getElementById('progressText').textContent = `${stats.stats.sent + stats.stats.failed}/${stats.stats.total}`;
                }

                this.updateControls(stats.isMessaging);
            }
        } catch (error) {
            console.error('Failed to update stats:', error);
        }
    }

    updateControls(messaging) {
        document.getElementById('startBtn').disabled = messaging;
        document.getElementById('stopBtn').disabled = !messaging;
        document.getElementById('messageContent').disabled = messaging;
        document.getElementById('messageDelay').disabled = messaging;
        document.getElementById('includeNoRole').disabled = messaging;
        
        // Disable role checkboxes
        document.querySelectorAll('.role-checkbox').forEach(checkbox => {
            checkbox.disabled = messaging;
        });
    }

    addLog(message, type = 'info') {
        const logDiv = document.getElementById('messageLog');
        const timestamp = new Date().toLocaleTimeString();
        
        const logEntry = document.createElement('div');
        logEntry.className = `flex items-center space-x-2 ${
            type === 'error' ? 'text-red-400' : 
            type === 'success' ? 'text-green-400' : 
            type === 'warning' ? 'text-yellow-400' : 'text-gray-300'
        }`;
        
        logEntry.innerHTML = `
            <span class="text-gray-500 text-xs">[${timestamp}]</span>
            <span>${message}</span>
        `;
        
        logDiv.appendChild(logEntry);
        logDiv.scrollTop = logDiv.scrollHeight;

        // Keep only last 50 log entries
        while (logDiv.children.length > 50) {
            logDiv.removeChild(logDiv.firstChild);
        }
    }

    startPolling() {
        this.updateStats();
        this.pollingInterval = setInterval(() => {
            this.updateStats();
        }, 2000);
    }

    showLogin() {
        document.getElementById('loginScreen').classList.remove('hidden');
        document.getElementById('dashboard').classList.add('hidden');
    }

    showDashboard() {
        document.getElementById('loginScreen').classList.add('hidden');
        document.getElementById('dashboard').classList.remove('hidden');
    }

    logout() {
        this.token = null;
        localStorage.removeItem('token');
        if (this.pollingInterval) {
            clearInterval(this.pollingInterval);
        }
        this.showLogin();
    }
}

// Initialize dashboard when page loads
document.addEventListener('DOMContentLoaded', () => {
    new MassMessagingDashboard();
});

