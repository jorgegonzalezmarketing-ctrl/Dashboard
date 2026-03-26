/* ==========================================================================
   Habits & Dashboard Combined Module Logic
   ========================================================================== */

window.HabitsModule = {
    init() {
        this.cacheDOM();
        this.bindEvents();
        this.render();
    },

    cacheDOM() {
        this.mainList = document.getElementById('habits-main-list');
        this.habitForm = document.getElementById('habit-form');
        this.nameInput = document.getElementById('habit-name');
        this.iconInput = document.getElementById('habit-icon');
        this.iconSelector = document.getElementById('habit-icon-selector');
    },

    bindEvents() {
        if (this.habitForm) {
            this.habitForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.saveHabit();
            });
        }

        // Icon selection
        if (this.iconSelector) {
            this.iconSelector.addEventListener('click', (e) => {
                const iconBtn = e.target.closest('i');
                if (iconBtn) {
                    // clear active
                    this.iconSelector.querySelectorAll('i').forEach(el => el.classList.remove('active'));
                    iconBtn.classList.add('active');
                    this.iconInput.value = iconBtn.dataset.icon;
                }
            });
        }

        // Delegated events for checking and deleting
        document.addEventListener('click', (e) => {
            const checkBtn = e.target.closest('.check-btn');
            if (checkBtn && checkBtn.dataset.habitId) {
                this.toggleHabit(checkBtn.dataset.habitId);
            }
            
            const deleteBtn = e.target.closest('.delete-habit-btn');
            if (deleteBtn && deleteBtn.dataset.habitId) {
                this.deleteHabit(deleteBtn.dataset.habitId);
            }
        });
    },

    render() {
        if (!this.mainList) return;
        const habits = Store.getHabits();
        this.mainList.innerHTML = '';
        
        const todayStr = new Date().toISOString().split('T')[0];

        if (habits.length === 0) {
            this.mainList.innerHTML = `
                <div class="empty-state card">
                    <i class="fa-solid fa-leaf"></i>
                    <p>Aún no has añadido ningún hábito.</p>
                </div>
            `;
            return;
        }

        habits.forEach(habit => {
            const isCompletedToday = !!habit.logs[todayStr];
            
            const card = document.createElement('div');
            card.className = 'card habit-card';
            card.innerHTML = `
                <div class="habit-info">
                    <div class="habit-icon"><i class="fa-solid ${habit.icon}"></i></div>
                    <div class="habit-details">
                        <h3>${this.escapeHTML(habit.name)}</h3>
                        <div class="habit-streak">
                            <i class="fa-solid fa-fire ${habit.streak > 0 ? 'streak-active' : ''}"></i>
                            ${habit.streak} días de racha
                        </div>
                    </div>
                </div>
                <div class="habit-actions">
                    <button class="icon-btn delete-habit-btn" data-habit-id="${habit.id}" title="Eliminar Hábito">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                    <button class="check-btn ${isCompletedToday ? 'completed' : ''}" data-habit-id="${habit.id}">
                        <i class="fa-solid fa-check"></i>
                    </button>
                </div>
            `;
            this.mainList.appendChild(card);
        });
    },

    saveHabit() {
        const name = this.nameInput.value.trim();
        if (!name) return;

        Store.saveHabit({
            name: name,
            icon: this.iconInput.value
        });
        
        app.closeAllModals();
        this.render();
        if (window.Dashboard) window.Dashboard.render();
    },

    toggleHabit(id) {
        const todayStr = new Date().toISOString().split('T')[0];
        Store.toggleHabitLog(id, todayStr);
        this.render();
        if (window.Dashboard) window.Dashboard.render();
    },

    deleteHabit(id) {
        if(confirm('¿Estás seguro de que deseas eliminar este hábito?')) {
            Store.deleteHabit(id);
            this.render();
            if (window.Dashboard) window.Dashboard.render();
        }
    },

    resetForm() {
        if (this.habitForm) this.habitForm.reset();
        // Reset icon selection to first
        if (this.iconSelector) {
            const icons = this.iconSelector.querySelectorAll('i');
            icons.forEach(el => el.classList.remove('active'));
            if(icons[0]) {
                icons[0].classList.add('active');
                this.iconInput.value = icons[0].dataset.icon;
            }
        }
    },

    escapeHTML(str) {
        let div = document.createElement('div');
        div.appendChild(document.createTextNode(str));
        return div.innerHTML;
    }
};

window.Dashboard = {
    init() {
        this.render();
    },

    render() {
        // Update stats
        const tasks = Store.getTasks();
        const habits = Store.getHabits();

        const pendingTasks = tasks.filter(t => t.status === 'pending').length;
        const doneTasks = tasks.filter(t => t.status === 'completed').length;
        
        let activeStreaks = 0;
        habits.forEach(h => { if(h.streak > 0) activeStreaks++; });

        const elTasksDone = document.getElementById('stat-tasks-done');
        const elTasksPending = document.getElementById('stat-tasks-pending');
        const elHabitsStreak = document.getElementById('stat-habits-streak');

        if(elTasksDone) elTasksDone.textContent = doneTasks;
        if(elTasksPending) elTasksPending.textContent = pendingTasks;
        if(elHabitsStreak) elHabitsStreak.textContent = activeStreaks;

        // Render Today's active tasks (Top 5 Pending / In Progress)
        const widgetTasksList = document.getElementById('widget-tasks-list');
        if (widgetTasksList) {
            const activeTasks = tasks.filter(t => t.status !== 'completed')
                .sort((a, b) => {
                    // Priority map
                    const pMap = { high: 3, medium: 2, low: 1 };
                    return pMap[b.priority] - pMap[a.priority]; // Sort by priority desc
                })
                .slice(0, 5);

            if (activeTasks.length === 0) {
                widgetTasksList.innerHTML = '<div class="empty-state"><p>¡Estás al día con todo!</p></div>';
            } else {
                widgetTasksList.innerHTML = activeTasks.map(t => `
                    <div class="widget-task-item">
                        <span class="text-sm font-medium">${this.escapeHTML(t.title)}</span>
                        <span class="priority-badge priority-${t.priority}">${this.translatePriority(t.priority)}</span>
                    </div>
                `).join('');
            }
        }

        // Render Today's Habits
        const widgetHabitsList = document.getElementById('widget-habits-list');
        if (widgetHabitsList) {
            const todayStr = new Date().toISOString().split('T')[0];
            
            if (habits.length === 0) {
                widgetHabitsList.innerHTML = '<div class="empty-state"><p>No hay hábitos en seguimiento.</p></div>';
            } else {
                widgetHabitsList.innerHTML = `<div class="habits-grid" style="gap: 0.5rem">
                    ${habits.map(h => {
                        const isDone = !!h.logs[todayStr];
                        return `
                        <div class="habit-card" style="padding: 0.75rem;">
                            <div class="habit-info">
                                <i class="fa-solid ${h.icon} ${isDone ? 'text-success' : 'text-secondary'}"></i>
                                <span style="font-size: 0.875rem; font-weight: 500">${this.escapeHTML(h.name)}</span>
                            </div>
                            <button class="check-btn ${isDone ? 'completed' : ''}" style="width:32px; height:32px; font-size: 1rem" data-habit-id="${h.id}">
                                <i class="fa-solid fa-check"></i>
                            </button>
                        </div>
                        `
                    }).join('')}
                </div>`;
            }
        }
    },

    escapeHTML(str) {
        let div = document.createElement('div');
        div.appendChild(document.createTextNode(str));
        return div.innerHTML;
    },

    translatePriority(prio) {
        const trans = { 'low': 'Baja', 'medium': 'Media', 'high': 'Alta' };
        return trans[prio] || prio;
    }
}

document.addEventListener('store-ready', () => {
    window.HabitsModule.init();
    window.Dashboard.init();
});
