/* ==========================================================================
   Tasks Module Logic
   ========================================================================== */

window.TasksModule = {
    sortables: [],

    init() {
        this.cacheDOM();
        this.bindEvents();
        this.initSortable();
        this.render();
    },

    cacheDOM() {
        // Kanban Columns
        this.colPending = document.getElementById('col-pending');
        this.colInProgress = document.getElementById('col-inprogress');
        this.colCompleted = document.getElementById('col-completed');

        // Counters
        this.countPending = document.getElementById('count-pending');
        this.countInProgress = document.getElementById('count-inprogress');
        this.countCompleted = document.getElementById('count-completed');

        // Form
        this.taskForm = document.getElementById('task-form');
        this.taskIdInput = document.getElementById('task-id');
        this.taskTitleInput = document.getElementById('task-title');
        this.taskPriorityInput = document.getElementById('task-priority');
        this.taskStatusInput = document.getElementById('task-status');
        this.modalTitle = document.getElementById('task-modal-title');
    },

    bindEvents() {
        if (!this.taskForm) return;

        this.taskForm.addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveTask();
        });
        
        // Listen for task delete actions from DOM
        document.addEventListener('click', (e) => {
            if (e.target.closest('.delete-task-btn')) {
                const btn = e.target.closest('.delete-task-btn');
                const id = btn.dataset.id;
                this.deleteTask(id);
            }
            if (e.target.closest('.edit-task-btn')) {
                const btn = e.target.closest('.edit-task-btn');
                const id = btn.dataset.id;
                this.editTask(id);
            }
        });
    },

    initSortable() {
        const options = {
            group: 'shared', // set both lists to same group
            animation: 150,
            ghostClass: 'sortable-ghost',
            onEnd: (evt) => {
                const itemEl = evt.item;  // dragged HTMLElement
                const newCol = evt.to;    // target list
                const taskId = itemEl.dataset.id;
                
                let newStatus = 'pending';
                if (newCol.id === 'col-inprogress') newStatus = 'in-progress';
                else if (newCol.id === 'col-completed') newStatus = 'completed';

                Store.updateTaskStatus(taskId, newStatus);
                this.render(); // Re-render to update badges and dashboard
                if (window.Dashboard) window.Dashboard.render();
            },
        };

        if (this.colPending && typeof Sortable !== 'undefined') {
            this.sortables.push(new Sortable(this.colPending, options));
            this.sortables.push(new Sortable(this.colInProgress, options));
            this.sortables.push(new Sortable(this.colCompleted, options));
        }
    },

    render() {
        const tasks = Store.getTasks();
        
        // Reset columns
        this.colPending.innerHTML = '';
        this.colInProgress.innerHTML = '';
        this.colCompleted.innerHTML = '';

        let pendingCount = 0;
        let inProgressCount = 0;
        let completedCount = 0;

        tasks.forEach(task => {
            const el = this.createTaskElement(task);
            if (task.status === 'pending') {
                this.colPending.appendChild(el);
                pendingCount++;
            } else if (task.status === 'in-progress') {
                this.colInProgress.appendChild(el);
                inProgressCount++;
            } else {
                this.colCompleted.appendChild(el);
                completedCount++;
            }
        });

        // Show empty states if needed
        if (pendingCount === 0) this.colPending.innerHTML = '<div class="empty-state">No hay tareas pendientes</div>';
        if (inProgressCount === 0) this.colInProgress.innerHTML = '<div class="empty-state">No hay tareas en curso</div>';
        if (completedCount === 0) this.colCompleted.innerHTML = '<div class="empty-state">No hay tareas completadas</div>';

        // Update badges
        this.countPending.textContent = pendingCount;
        this.countInProgress.textContent = inProgressCount;
        this.countCompleted.textContent = completedCount;
    },

    createTaskElement(task) {
        const div = document.createElement('div');
        div.className = 'task-item';
        div.dataset.id = task.id;
        
        // Format date efficiently
        const dateStr = new Date(task.updatedAt).toLocaleDateString('es-ES', { month: 'short', day: 'numeric' });

        div.innerHTML = `
            <div class="task-title">${this.escapeHTML(task.title)}</div>
            <div class="task-meta">
                <span class="priority-badge priority-${task.priority}">${this.translatePriority(task.priority)}</span>
                <span class="task-date"><i class="fa-regular fa-clock"></i> ${dateStr}</span>
            </div>
            <div class="task-actions">
                <button class="icon-btn edit-task-btn" data-id="${task.id}" title="Editar"><i class="fa-solid fa-pen"></i></button>
                <button class="icon-btn delete-task-btn" data-id="${task.id}" title="Eliminar"><i class="fa-solid fa-trash"></i></button>
            </div>
        `;
        return div;
    },

    translatePriority(prio) {
        const trans = { 'low': 'Baja', 'medium': 'Media', 'high': 'Alta' };
        return trans[prio] || prio;
    },

    saveTask() {
        const title = this.taskTitleInput.value.trim();
        if (!title) return;

        const taskData = {
            id: this.taskIdInput.value || null, // If empty, Store generates one
            title: title,
            priority: this.taskPriorityInput.value,
            status: this.taskStatusInput.value
        };

        Store.saveTask(taskData);
        app.closeAllModals();
        this.render();
        if (window.Dashboard) window.Dashboard.render();
    },

    deleteTask(id) {
        if(confirm('¿Estás seguro de que deseas eliminar esta tarea?')) {
            Store.deleteTask(id);
            this.render();
            if (window.Dashboard) window.Dashboard.render();
        }
    },

    editTask(id) {
        const task = Store.getTasks().find(t => t.id === id);
        if (task) {
            this.taskIdInput.value = task.id;
            this.taskTitleInput.value = task.title;
            this.taskPriorityInput.value = task.priority;
            this.taskStatusInput.value = task.status;
            this.modalTitle.textContent = 'Editar Tarea';
            app.openModal('task-modal');
        }
    },

    resetForm() {
        this.taskForm.reset();
        this.taskIdInput.value = '';
        this.taskStatusInput.value = 'pending'; // Default newly creating to pending
        this.modalTitle.textContent = 'Nueva Tarea';
    },

    escapeHTML(str) {
        let div = document.createElement('div');
        div.appendChild(document.createTextNode(str));
        return div.innerHTML;
    }
};

document.addEventListener('store-ready', () => {
    window.TasksModule.init();
});
