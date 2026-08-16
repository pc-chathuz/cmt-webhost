/**
 * CHATHU-MD Web Deploy Platform
 * Production-Ready Frontend Architecture
 * 
 * NOTE: This implementation uses a Simulation Backend for demonstration.
 * To connect to real infrastructure, replace `DeploymentService` methods
 * with actual fetch() calls to your API.
 */

// --- STATE MANAGEMENT ---
const Store = {
    user: { name: "Demo User", email: "dev@chathu.md" },
    sites: JSON.parse(localStorage.getItem('chathu_sites') || '[]'),
    
    addSite(site) {
        this.sites.unshift(site);
        localStorage.setItem('chathu_sites', JSON.stringify(this.sites));
        this.notify('sitesUpdated');
    },
    
    deleteSite(id) {
        this.sites = this.sites.filter(s => s.id !== id);
        localStorage.setItem('chathu_sites', JSON.stringify(this.sites));
        this.notify('sitesUpdated');
    },

    listeners: {},
    on(event, cb) { this.listeners[event] = cb; },
    notify(event) { if (this.listeners[event]) this.listeners[event](); }
};

// --- UTILITIES ---
const Utils = {
    formatBytes(bytes) {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
    },
    
    validateSiteName(name) {
        if (!name) return { valid: false, msg: "Site name is required" };
        if (name.length < 3) return { valid: false, msg: "Min 3 characters" };
        if (!/^[a-z0-9-]+$/.test(name)) return { valid: false, msg: "Only lowercase letters, numbers, hyphens" };
        // Simulate reserved names check
        const reserved = ['admin', 'api', 'www', 'mail', 'ftp', 'chathu'];
        if (reserved.includes(name)) return { valid: false, msg: "Reserved name" };
        // Simulate uniqueness check
        if (Store.sites.some(s => s.name === name)) return { valid: false, msg: "Name already taken" };
        return { valid: true, msg: "Available ✨" };
    },

    generateId() { return Date.now().toString(36) + Math.random().toString(36).substr(2); }
};

// --- TOAST SYSTEM ---
const Toast = {
    show(msg, type = 'info') {
        const container = document.getElementById('toast-container');
        const el = document.createElement('div');
        el.className = `toast ${type}`;
        el.innerHTML = `<span>${type === 'success' ? '✓' : type === 'error' ? '✕' : 'ℹ'}</span> ${msg}`;
        container.appendChild(el);
        setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 300); }, 4000);
    }
};

// --- MOCK BACKEND SERVICE ---
// Replace this object's methods with real API calls for production
const DeploymentService = {
    async deploy(files, siteName) {
        // SIMULATION: In reality, this would be FormData upload to S3/GCS + DB entry
        return new Promise((resolve, reject) => {
            const steps = [
                { pct: 10, msg: "Uploading files..." },
                { pct: 30, msg: "Validating project structure..." },
                { pct: 50, msg: "Scanning for security issues..." },
                { pct: 70, msg: "Optimizing assets..." },
                { pct: 85, msg: `Provisioning ${siteName}.cmt...` },
                { pct: 95, msg: "Finalizing DNS propagation..." },
                { pct: 100, msg: "Complete!" }
            ];

            let currentStep = 0;
            const interval = setInterval(() => {
                if (currentStep >= steps.length) {
                    clearInterval(interval);
                    resolve({
                        id: Utils.generateId(),
                        name: siteName,
                        url: `https://${siteName}.cmt`,
                        status: 'Live',
                        size: Array.from(files).reduce((acc, f) => acc + f.size, 0),
                        fileCount: files.length,
                        deployedAt: new Date().toISOString()
                    });
                } else {
                    this.onProgress?.(steps[currentStep]);
                    currentStep++;
                }
            }, 600); // Simulate ~4s total deploy time
        });
    }
};

// --- ROUTER & VIEW CONTROLLER ---
const Router = {
    routes: {
        home: 'tpl-home',
        deploy: 'tpl-deploy',
        dashboard: 'tpl-dashboard'
    },
    
    navigate(view) {
        const main = document.getElementById('main-content');
        const tpl = document.getElementById(this.routes[view]);
        
        if (!tpl) return console.error(`View ${view} not found`);
        
        main.innerHTML = '';
        main.appendChild(tpl.content.cloneNode(true));
        
        // Initialize view-specific logic
        if (view === 'deploy') DeployPage.init();
        if (view === 'dashboard') DashboardPage.init();
        
        // Update nav state
        this.updateNav(view);
        window.scrollTo(0, 0);
    },

    updateNav(currentView) {
        const nav = document.getElementById('auth-nav');
        const isActive = (v) => currentView === v ? 'btn btn-outline' : 'btn btn-ghost';
        nav.innerHTML = `
            <button class="${isActive('home')}" onclick="router.navigate('home')">Home</button>
            <button class="${isActive('dashboard')}" onclick="router.navigate('dashboard')">My Sites</button>
            <button class="btn btn-primary" onclick="router.navigate('deploy')">Deploy</button>
        `;
    }
};

// --- PAGE LOGIC: DEPLOY ---
const DeployPage = {
    files: null,
    
    init() {
        const dropZone = document.getElementById('drop-zone');
        const fileInput = document.getElementById('file-input');
        const nameInput = document.getElementById('site-name-input');
        const deployBtn = document.getElementById('deploy-btn');
        
        // Drag & Drop Handling
        ['dragenter', 'dragover'].forEach(e => 
            dropZone.addEventListener(e, (ev) => { ev.preventDefault(); dropZone.classList.add('dragover'); })
        );
        ['dragleave', 'drop'].forEach(e => 
            dropZone.addEventListener(e, (ev) => { ev.preventDefault(); dropZone.classList.remove('dragover'); })
        );
        
        dropZone.addEventListener('drop', (e) => this.handleFiles(e.dataTransfer.files));
        dropZone.addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', (e) => this.handleFiles(e.target.files));
        
        // Name Validation
        nameInput.addEventListener('input', (e) => {
            const val = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '');
            e.target.value = val; // Force clean input
            const result = Utils.validateSiteName(val);
            const msgEl = document.getElementById('name-validation');
            msgEl.textContent = val ? result.msg : '';
            msgEl.className = `validation-msg ${val ? (result.valid ? 'success' : 'error') : ''}`;
            deployBtn.disabled = !result.valid || !this.files;
        });
        
        deployBtn.addEventListener('click', () => this.startDeployment());
    },
    
    handleFiles(fileList) {
        if (!fileList.length) return;
        this.files = fileList;
        
        // Show config panel
        document.getElementById('drop-zone').style.display = 'none';
        document.getElementById('config-panel').style.display = 'block';
        
        // Populate stats
        const totalSize = Array.from(fileList).reduce((acc, f) => acc + f.size, 0);
        document.getElementById('file-count').textContent = fileList.length;
        document.getElementById('total-size').textContent = Utils.formatBytes(totalSize);
        
        // Auto-suggest name from first folder/file if possible
        const suggested = fileList[0].webkitRelativePath?.split('/')[0] || 'my-site';
        const input = document.getElementById('site-name-input');
        if (!input.value) {
            input.value = suggested.toLowerCase().replace(/[^a-z0-9-]/g, '-');
            input.dispatchEvent(new Event('input'));
        }
        
        Toast.show(`${fileList.length} files selected`, 'info');
    },
    
    async startDeployment() {
        const name = document.getElementById('site-name-input').value;
        const validation = Utils.validateSiteName(name);
        
        if (!validation.valid) return Toast.show(validation.msg, 'error');
        
        // UI Transition
        document.getElementById('config-panel').style.display = 'none';
        const progressEl = document.getElementById('deploy-progress');
        progressEl.style.display = 'block';
        
        const fill = document.getElementById('progress-fill');
        const stepText = document.getElementById('progress-step');
        const titleText = document.getElementById('progress-title');
        
        // Hook into mock service progress
        DeploymentService.onProgress = (step) => {
            fill.style.width = `${step.pct}%`;
            stepText.textContent = step.msg;
        };
        
        try {
            const result = await DeploymentService.deploy(this.files, name);
            
            // Save to store
            Store.addSite(result);
            
            // Show Success
            progressEl.style.display = 'none';
            const successEl = document.getElementById('deploy-success');
            successEl.style.display = 'block';
            document.getElementById('final-url').textContent = result.url;
            document.getElementById('visit-link').href = result.url;
            
            Toast.show('Deployment successful! 🚀', 'success');
            
        } catch (err) {
            progressEl.style.display = 'none';
            document.getElementById('config-panel').style.display = 'block';
            Toast.show(err.message || 'Deployment failed', 'error');
        }
    }
};

// --- PAGE LOGIC: DASHBOARD ---
const DashboardPage = {
    init() {
        Store.on('sitesUpdated', () => this.render());
        this.render();
    },
    
    render() {
        const grid = document.getElementById('sites-grid');
        const empty = document.getElementById('empty-state');
        
        if (Store.sites.length === 0) {
            grid.style.display = 'none';
            empty.style.display = 'block';
            return;
        }
        
        grid.style.display = 'grid';
        empty.style.display = 'none';
        
        grid.innerHTML = Store.sites.map(site => `
            <div class="site-card glass">
                <div class="site-card-header">
                    <div>
                        <div class="site-name">${site.name}</div>
                        <a href="${site.url}" target="_blank" class="site-url">${site.url.replace('https://', '')}</a>
                    </div>
                    <span class="status-badge status-live">${site.status}</span>
                </div>
                <div class="site-meta">
                    <span>${Utils.formatBytes(site.size)}</span>
                    <span>${site.fileCount} files</span>
                    <span>${new Date(site.deployedAt).toLocaleDateString()}</span>
                </div>
                <div class="site-actions">
                    <a href="${site.url}" target="_blank" class="btn btn-outline">Visit</a>
                    <button class="btn btn-outline" onclick="Toast.show('Redeploy feature coming soon', 'info')">Redeploy</button>
                    <button class="btn btn-ghost" style="color:var(--danger)" onclick="if(confirm('Delete ${site.name}.cmt?')) Store.deleteSite('${site.id}')">🗑</button>
                </div>
            </div>
        `).join('');
    }
};

// --- CLIPBOARD UTILITY ---
const clipboard = {
    copy(text) {
        navigator.clipboard.writeText(text).then(() => Toast.show('URL copied to clipboard', 'success'));
    }
};

// --- INITIALIZATION ---
window.router = Router;
window.Toast = Toast;
window.Store = Store;
window.clipboard = clipboard;

// Start app
Router.navigate('home');