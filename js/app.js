/* ==========================================================================
   Main Application Logic (UI, Routing, Theme)
   ========================================================================== */

const app = {
    // Current state
    currentView: 'dashboard',

    init() {
        this.cacheDOM();
        this.bindEvents();
        this.applyTheme();
        this.updateDate();
        setInterval(() => this.updateDate(), 60000); // Update time every minute
        
        // Initial route setup
        this.navigate(this.currentView);
    },

    cacheDOM() {
        this.themeToggle = document.getElementById('theme-toggle');
        this.navItems = document.querySelectorAll('.nav-item');
        this.views = document.querySelectorAll('.view');
        this.viewTitle = document.getElementById('view-title');
        this.dateDisplay = document.getElementById('current-date');
        
        // Modals
        this.modals = document.querySelectorAll('.modal-overlay');
        this.closeModalBtns = document.querySelectorAll('.close-modal');
        this.mainFab = document.getElementById('main-fab');
        this.btnNewHabit = document.getElementById('btn-add-habit');
    },

    bindEvents() {
        // Theme toggling
        this.themeToggle.addEventListener('click', () => this.toggleTheme());

        // Navigation
        this.navItems.forEach(item => {
            item.addEventListener('click', (e) => {
                const viewId = e.currentTarget.dataset.view;
                this.navigate(viewId);
            });
        });

        // Modals
        this.mainFab.addEventListener('click', () => this.openModal('task-modal'));
        if (this.btnNewHabit) {
            this.btnNewHabit.addEventListener('click', () => this.openModal('habit-modal'));
        }

        this.closeModalBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                this.closeAllModals();
            });
        });

        // Close modal on outside click
        this.modals.forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) this.closeAllModals();
            });
        });
    },

    navigate(viewId) {
        // Update nav UI
        this.navItems.forEach(item => {
            if (item.dataset.view === viewId) {
                item.classList.add('active');
                this.viewTitle.textContent = item.querySelector('span').textContent;
            } else {
                item.classList.remove('active');
            }
        });

        // Update View Display
        this.views.forEach(view => {
            if (view.id === `view-${viewId}`) {
                view.classList.add('active');
            } else {
                view.classList.remove('active');
            }
        });

        this.currentView = viewId;

        // Trigger updates depending on view
        if (viewId === 'dashboard' && window.Dashboard) {
            window.Dashboard.render();
        } else if (viewId === 'tasks' && window.TasksModule) {
            window.TasksModule.render();
        } else if (viewId === 'habits' && window.HabitsModule) {
            window.HabitsModule.render();
        }

        // Contextual FAB logic
        if (viewId === 'habits') {
            this.mainFab.innerHTML = '<i class="fa-solid fa-plus"></i>';
            this.mainFab.onclick = () => this.openModal('habit-modal');
        } else {
            this.mainFab.innerHTML = '<i class="fa-solid fa-plus"></i>';
            this.mainFab.onclick = () => this.openModal('task-modal');
        }
    },

    applyTheme() {
        const theme = Store.getTheme();
        document.documentElement.setAttribute('data-theme', theme);
        this.updateThemeIcon(theme);
    },

    toggleTheme() {
        const currentTheme = Store.getTheme();
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        Store.setTheme(newTheme);
        document.documentElement.setAttribute('data-theme', newTheme);
        this.updateThemeIcon(newTheme);
    },

    updateThemeIcon(theme) {
        if (theme === 'dark') {
            this.themeToggle.innerHTML = '<i class="fa-solid fa-sun"></i>';
        } else {
            this.themeToggle.innerHTML = '<i class="fa-solid fa-moon"></i>';
        }
    },

    updateDate() {
        const options = { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' };
        this.dateDisplay.textContent = new Date().toLocaleDateString('es-ES', options);
    },

    openModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.add('active');
            // Form specific logic
            if (modalId === 'task-modal' && window.TasksModule) {
                window.TasksModule.resetForm();
                document.getElementById('task-title').focus();
            } else if (modalId === 'habit-modal' && window.HabitsModule) {
                window.HabitsModule.resetForm();
                document.getElementById('habit-name').focus();
            }
        }
    },

    closeAllModals() {
        this.modals.forEach(m => m.classList.remove('active'));
    }
};

// Initialize app when Store is fully loaded
document.addEventListener('store-ready', () => {
    app.init();
});

// Real-time synchronization re-rendering
document.addEventListener('firebase-sync-updated', () => {
    if (app.currentView === 'dashboard' && window.Dashboard) window.Dashboard.render();
    else if (app.currentView === 'tasks' && window.TasksModule) window.TasksModule.render();
    else if (app.currentView === 'habits' && window.HabitsModule) window.HabitsModule.render();
});
