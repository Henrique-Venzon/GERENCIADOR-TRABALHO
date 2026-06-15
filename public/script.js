/**
 * TAC Transportes - Task Manager
 * Professional SaaS-style Task Management System
 * Pure JavaScript ES6+ - No external dependencies
 */

// ============================================
// LOCAL STORAGE SERVICE
// ============================================

class StorageService {
    constructor() {
        this.TASKS_KEY = 'tac_tasks';
        this.THEME_KEY = 'tac_theme';
        this.VIEW_KEY = 'tac_view';
    }

    // Get all tasks from localStorage
    getTasks() {
        try {
            const tasks = localStorage.getItem(this.TASKS_KEY);
            return tasks ? JSON.parse(tasks) : [];
        } catch (error) {
            console.error('Error reading tasks from localStorage:', error);
            return [];
        }
    }

    // Save all tasks to localStorage
    saveTasks(tasks) {
        try {
            localStorage.setItem(this.TASKS_KEY, JSON.stringify(tasks));
            return true;
        } catch (error) {
            console.error('Error saving tasks to localStorage:', error);
            return false;
        }
    }

    // Get theme preference
    getTheme() {
        return localStorage.getItem(this.THEME_KEY) || 'light';
    }

    // Save theme preference
    saveTheme(theme) {
        localStorage.setItem(this.THEME_KEY, theme);
    }

    // Get view preference
    getView() {
        return localStorage.getItem(this.VIEW_KEY) || 'list';
    }

    // Save view preference
    saveView(view) {
        localStorage.setItem(this.VIEW_KEY, view);
    }
}

// ============================================
// TASK MANAGER CLASS
// ============================================

class TaskManager {
    constructor() {
        this.storage = new StorageService();
        this.tasks = [];
        this.filters = {
            search: '',
            status: '',
            priority: '',
            category: '',
            responsible: '',
            period: '',
            dateFrom: null,
            dateTo: null
        };
        this.currentView = 'list';
        this.taskToDelete = null;
        this.editingTaskId = null;

        this.init();
    }

    // ============================================
    // INITIALIZATION
    // ============================================

    init() {
        // Load initial data
        this.tasks = this.storage.getTasks();
        this.currentView = this.storage.getView();

        // Initialize theme
        this.initTheme();

        // Initialize event listeners
        this.initEventListeners();

        // Initial render
        this.renderTasks();
        this.updateDashboard();

        // Set view
        this.setView(this.currentView);
    }

    initTheme() {
        const savedTheme = this.storage.getTheme();
        document.documentElement.setAttribute('data-theme', savedTheme);
    }

    initEventListeners() {
        // Theme toggle
        document.getElementById('themeToggle').addEventListener('click', () => this.toggleTheme());

        // New task button
        document.getElementById('newTaskBtn').addEventListener('click', () => this.openTaskModal());

        // Task form
        document.getElementById('taskForm').addEventListener('submit', (e) => this.handleFormSubmit(e));

        // Cancel button
        document.getElementById('cancelBtn').addEventListener('click', () => this.closeTaskModal());

        // Modal close buttons
        document.getElementById('modalClose').addEventListener('click', () => this.closeTaskModal());
        document.getElementById('exportModalClose').addEventListener('click', () => this.closeExportModal());
        document.getElementById('detailModalClose').addEventListener('click', () => this.closeDetailModal());
        document.getElementById('deleteModalClose').addEventListener('click', () => this.closeDeleteModal());

        // Overlay clicks to close modals
        document.getElementById('taskModal').addEventListener('click', (e) => {
            if (e.target.classList.contains('modal-overlay')) this.closeTaskModal();
        });
        document.getElementById('exportModal').addEventListener('click', (e) => {
            if (e.target.classList.contains('modal-overlay')) this.closeExportModal();
        });
        document.getElementById('detailModal').addEventListener('click', (e) => {
            if (e.target.classList.contains('modal-overlay')) this.closeDetailModal();
        });
        document.getElementById('deleteModal').addEventListener('click', (e) => {
            if (e.target.classList.contains('modal-overlay')) this.closeDeleteModal();
        });

        // Escape key to close modals
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeTaskModal();
                this.closeExportModal();
                this.closeDetailModal();
                this.closeDeleteModal();
            }
        });

        // Responsible change - show/hide third party field
        document.getElementById('taskResponsible').addEventListener('change', (e) => {
            const thirdPartyGroup = document.getElementById('thirdPartyGroup');
            const taskThirdParty = document.getElementById('taskThirdParty');
            if (e.target.value === 'third') {
                thirdPartyGroup.classList.remove('hidden');
                taskThirdParty.required = true;
            } else {
                thirdPartyGroup.classList.add('hidden');
                taskThirdParty.required = false;
            }
        });

        // Search input
        const searchInput = document.getElementById('searchInput');
        searchInput.addEventListener('input', (e) => {
            this.filters.search = e.target.value;
            this.renderTasks();
            this.toggleClearSearch();
        });

        // Clear search
        document.getElementById('clearSearch').addEventListener('click', () => {
            searchInput.value = '';
            this.filters.search = '';
            this.renderTasks();
            this.toggleClearSearch();
        });

        // Filters
        document.getElementById('filterStatus').addEventListener('change', (e) => {
            this.filters.status = e.target.value;
            this.renderTasks();
        });
        document.getElementById('filterPriority').addEventListener('change', (e) => {
            this.filters.priority = e.target.value;
            this.renderTasks();
        });
        document.getElementById('filterCategory').addEventListener('change', (e) => {
            this.filters.category = e.target.value;
            this.renderTasks();
        });
        document.getElementById('filterResponsible').addEventListener('change', (e) => {
            this.filters.responsible = e.target.value;
            this.renderTasks();
        });
        document.getElementById('filterPeriod').addEventListener('change', (e) => {
            this.filters.period = e.target.value;
            const customPeriod = document.getElementById('customPeriod');
            if (e.target.value === 'custom') {
                customPeriod.classList.remove('hidden');
            } else {
                customPeriod.classList.add('hidden');
                this.filters.dateFrom = null;
                this.filters.dateTo = null;
                this.renderTasks();
            }
        });

        // Custom period
        document.getElementById('applyPeriod').addEventListener('click', () => {
            const dateFrom = document.getElementById('dateFrom').value;
            const dateTo = document.getElementById('dateTo').value;
            if (dateFrom && dateTo) {
                this.filters.dateFrom = new Date(dateFrom);
                this.filters.dateTo = new Date(dateTo + 'T23:59:59');
                this.renderTasks();
            }
        });

        // View toggle
        document.querySelectorAll('.view-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const view = e.currentTarget.dataset.view;
                this.setView(view);
            });
        });

        // Export/Import button
        document.getElementById('exportBtn').addEventListener('click', () => this.openExportModal());

        // Export JSON
        document.getElementById('exportJson').addEventListener('click', () => this.exportToJSON());

        // Export CSV
        document.getElementById('exportCsv').addEventListener('click', () => this.exportToCSV());

        // Import JSON
        document.getElementById('importJson').addEventListener('change', (e) => this.importFromJSON(e));

        // Delete confirmation
        document.getElementById('cancelDelete').addEventListener('click', () => this.closeDeleteModal());
        document.getElementById('confirmDelete').addEventListener('click', () => this.confirmDelete());
    }

    // ============================================
    // THEME MANAGEMENT
    // ============================================

    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', newTheme);
        this.storage.saveTheme(newTheme);
    }

    // ============================================
    // VIEW MANAGEMENT
    // ============================================

    setView(view) {
        this.currentView = view;
        this.storage.saveView(view);

        // Update button states
        document.querySelectorAll('.view-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.view === view);
        });

        // Update list class
        const tasksList = document.getElementById('tasksList');
        tasksList.className = 'tasks-list ' + view + '-view';

        this.renderTasks();
    }

    // ============================================
    // TASK MODAL MANAGEMENT
    // ============================================

    openTaskModal(taskId = null) {
        const modal = document.getElementById('taskModal');
        const modalTitle = document.getElementById('modalTitle');
        const form = document.getElementById('taskForm');

        if (taskId) {
            // Editing existing task
            this.editingTaskId = taskId;
            const task = this.tasks.find(t => t.id === taskId);
            if (task) {
                modalTitle.textContent = 'Editar Tarefa';
                this.populateForm(task);
            }
        } else {
            // Creating new task
            this.editingTaskId = null;
            modalTitle.textContent = 'Nova Tarefa';
            form.reset();
            document.getElementById('taskPriority').value = 'medium';
            document.getElementById('taskStatus').value = 'pending';
            document.getElementById('taskResponsible').value = 'me';
            document.getElementById('thirdPartyGroup').classList.add('hidden');
        }

        modal.classList.add('active');
        document.getElementById('taskTitle').focus();
    }

    closeTaskModal() {
        const modal = document.getElementById('taskModal');
        modal.classList.remove('active');
        this.editingTaskId = null;
    }

    populateForm(task) {
        document.getElementById('taskId').value = task.id;
        document.getElementById('taskTitle').value = task.title;
        document.getElementById('taskDescription').value = task.description;
        document.getElementById('taskCategory').value = task.category;
        document.getElementById('taskPriority').value = task.priority;
        document.getElementById('taskResponsible').value = task.responsible;
        document.getElementById('taskStatus').value = task.status;
        document.getElementById('taskNotes').value = task.notes || '';

        if (task.deadlineDate) {
            document.getElementById('taskDeadlineDate').value = task.deadlineDate;
        }
        if (task.deadlineTime) {
            document.getElementById('taskDeadlineTime').value = task.deadlineTime;
        }

        // Show/hide third party field
        const thirdPartyGroup = document.getElementById('thirdPartyGroup');
        if (task.responsible === 'third') {
            thirdPartyGroup.classList.remove('hidden');
            document.getElementById('taskThirdParty').value = task.thirdPartyName || '';
        } else {
            thirdPartyGroup.classList.add('hidden');
        }
    }

    handleFormSubmit(e) {
        e.preventDefault();

        const title = document.getElementById('taskTitle').value.trim();
        const description = document.getElementById('taskDescription').value.trim();
        const category = document.getElementById('taskCategory').value;
        const priority = document.getElementById('taskPriority').value;
        const responsible = document.getElementById('taskResponsible').value;
        const thirdPartyName = responsible === 'third' ? document.getElementById('taskThirdParty').value : '';
        const deadlineDate = document.getElementById('taskDeadlineDate').value;
        const deadlineTime = document.getElementById('taskDeadlineTime').value;
        const status = document.getElementById('taskStatus').value;
        const notes = document.getElementById('taskNotes').value.trim();

        // Validation
        if (!title || !description) {
            this.showToast('Preencha os campos obrigatorios', 'error');
            return;
        }

        if (responsible === 'third' && !thirdPartyName) {
            this.showToast('Selecione o nome do terceiro', 'error');
            return;
        }

        if (this.editingTaskId) {
            // Update existing task
            this.updateTask(this.editingTaskId, {
                title,
                description,
                category,
                priority,
                responsible,
                thirdPartyName,
                deadlineDate,
                deadlineTime,
                status,
                notes
            });
        } else {
            // Create new task
            this.createTask({
                title,
                description,
                category,
                priority,
                responsible,
                thirdPartyName,
                deadlineDate,
                deadlineTime,
                status,
                notes
            });
        }
    }

    // ============================================
    // CRUD OPERATIONS
    // ============================================

    createTask(data) {
        const now = new Date();
        const task = {
            id: this.generateId(),
            title: data.title,
            description: data.description,
            category: data.category,
            priority: data.priority,
            responsible: data.responsible,
            thirdPartyName: data.thirdPartyName,
            deadlineDate: data.deadlineDate,
            deadlineTime: data.deadlineTime,
            status: data.status,
            notes: data.notes,
            starred: false,
            createdAt: now.toISOString(),
            updatedAt: null,
            completedAt: null,
            history: [{
                action: 'created',
                timestamp: now.toISOString(),
                message: 'Tarefa criada'
            }]
        };

        this.tasks.push(task);
        this.storage.saveTasks(this.tasks);
        this.closeTaskModal();
        this.renderTasks();
        this.updateDashboard();
        this.showToast('Tarefa criada com sucesso', 'success');
    }

    updateTask(taskId, data) {
        const taskIndex = this.tasks.findIndex(t => t.id === taskId);
        if (taskIndex === -1) return;

        const task = this.tasks[taskIndex];
        const now = new Date();
        const previousStatus = task.status;

        // Update task data
        Object.assign(task, {
            title: data.title,
            description: data.description,
            category: data.category,
            priority: data.priority,
            responsible: data.responsible,
            thirdPartyName: data.thirdPartyName,
            deadlineDate: data.deadlineDate,
            deadlineTime: data.deadlineTime,
            status: data.status,
            notes: data.notes,
            updatedAt: now.toISOString()
        });

        // Check if status changed to completed
        if (previousStatus !== 'completed' && data.status === 'completed') {
            task.completedAt = now.toISOString();
            task.history.push({
                action: 'completed',
                timestamp: now.toISOString(),
                message: 'Tarefa concluida'
            });
        }

        // Add history entry
        task.history.push({
            action: 'edited',
            timestamp: now.toISOString(),
            message: 'Tarefa editada'
        });

        this.tasks[taskIndex] = task;
        this.storage.saveTasks(this.tasks);
        this.closeTaskModal();
        this.renderTasks();
        this.updateDashboard();
        this.showToast('Tarefa atualizada com sucesso', 'success');
    }

    deleteTask(taskId) {
        const taskIndex = this.tasks.findIndex(t => t.id === taskId);
        if (taskIndex === -1) return;

        this.tasks.splice(taskIndex, 1);
        this.storage.saveTasks(this.tasks);
        this.renderTasks();
        this.updateDashboard();
        this.showToast('Tarefa excluida com sucesso', 'success');
    }

    duplicateTask(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;

        const now = new Date();
        const duplicated = {
            ...JSON.parse(JSON.stringify(task)),
            id: this.generateId(),
            title: task.title + ' (Copia)',
            status: 'pending',
            starred: false,
            createdAt: now.toISOString(),
            updatedAt: null,
            completedAt: null,
            history: [{
                action: 'created',
                timestamp: now.toISOString(),
                message: 'Tarefa duplicada de #' + task.id.slice(0, 8)
            }]
        };

        this.tasks.push(duplicated);
        this.storage.saveTasks(this.tasks);
        this.renderTasks();
        this.updateDashboard();
        this.showToast('Tarefa duplicada com sucesso', 'success');
    }

    archiveTask(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;

        const now = new Date();
        task.status = 'archived';
        task.updatedAt = now.toISOString();
        task.history.push({
            action: 'archived',
            timestamp: now.toISOString(),
            message: 'Tarefa arquivada'
        });

        this.storage.saveTasks(this.tasks);
        this.renderTasks();
        this.updateDashboard();
        this.showToast('Tarefa arquivada com sucesso', 'success');
    }

    restoreTask(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;

        const now = new Date();
        task.status = 'pending';
        task.updatedAt = now.toISOString();
        task.history.push({
            action: 'restored',
            timestamp: now.toISOString(),
            message: 'Tarefa restaurada'
        });

        this.storage.saveTasks(this.tasks);
        this.renderTasks();
        this.updateDashboard();
        this.showToast('Tarefa restaurada com sucesso', 'success');
    }

    toggleStar(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;

        task.starred = !task.starred;
        this.storage.saveTasks(this.tasks);
        this.renderTasks();
        this.updateDashboard();
    }

    toggleComplete(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;

        const now = new Date();
        if (task.status === 'completed') {
            task.status = 'pending';
            task.completedAt = null;
            task.history.push({
                action: 'reopened',
                timestamp: now.toISOString(),
                message: 'Tarefa reaberta'
            });
        } else {
            task.status = 'completed';
            task.completedAt = now.toISOString();
            task.history.push({
                action: 'completed',
                timestamp: now.toISOString(),
                message: 'Tarefa concluida'
            });
        }

        this.storage.saveTasks(this.tasks);
        this.renderTasks();
        this.updateDashboard();
        this.showToast(
            task.status === 'completed' ? 'Tarefa concluida' : 'Tarefa reaberta',
            'success'
        );
    }

    // ============================================
    // TASK DETAIL MODAL
    // ============================================

    openDetailModal(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;

        const modal = document.getElementById('detailModal');
        const body = document.getElementById('detailBody');
        const footer = document.getElementById('detailFooter');

        document.getElementById('detailTitle').textContent = task.title;

        body.innerHTML = this.renderDetailContent(task);
        footer.innerHTML = this.renderDetailActions(task);

        // Event delegation for detail actions
        footer.querySelectorAll('.detail-action-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.handleDetailAction(e, task.id));
        });

        modal.classList.add('active');
    }

    closeDetailModal() {
        const modal = document.getElementById('detailModal');
        modal.classList.remove('active');
    }

    renderDetailContent(task) {
        const categoryLabels = {
            comercial: 'Comercial',
            operacional: 'Operacional',
            transportes: 'Transportes',
            armazem: 'Armazem',
            financeiro: 'Financeiro',
            cliente: 'Cliente',
            contratos: 'Contratos',
            propostas: 'Propostas',
            cotacoes: 'Cotacoes',
            outros: 'Outros'
        };

        const priorityLabels = {
            low: 'Baixa',
            medium: 'Media',
            high: 'Alta',
            critical: 'Critica'
        };

        const statusLabels = {
            pending: 'Pendente',
            'in-progress': 'Em Andamento',
            waiting: 'Aguardando Terceiro',
            completed: 'Concluida',
            archived: 'Arquivada'
        };

        const deadlineCountdown = this.getDeadlineCountdown(task);
        const isOverdue = this.isTaskOverdue(task);

        return `
            <div class="detail-header">
                <div class="detail-title-section">
                    <h3>${this.escapeHtml(task.title)}</h3>
                    <span class="detail-id">ID: ${task.id.slice(0, 8)}</span>
                </div>
                <div class="detail-badges">
                    <span class="badge badge-priority-${task.priority}">${priorityLabels[task.priority]}</span>
                    <span class="badge badge-category">${categoryLabels[task.category]}</span>
                    <span class="badge badge-status badge-status-${task.status}">${statusLabels[task.status]}</span>
                    ${task.starred ? '<span class="badge" style="background-color: var(--warning-100); color: var(--warning-600);">Favorito</span>' : ''}
                </div>
            </div>

            <div class="detail-section">
                <h4>Descricao</h4>
                <p>${this.escapeHtml(task.description)}</p>
            </div>

            <div class="detail-grid">
                <div class="detail-item">
                    <label>Responsavel</label>
                    <span>${task.responsible === 'me' ? 'Comigo' : 'Terceiro - ' + (task.thirdPartyName || 'Nao informado')}</span>
                </div>
                <div class="detail-item">
                    <label>Prazo</label>
                    <span>${task.deadlineDate ? this.formatDate(task.deadlineDate) + (task.deadlineTime ? ' ' + task.deadlineTime : '') : 'Nao definido'}</span>
                    ${deadlineCountdown ? `<span class="${isOverdue ? 'task-deadline overdue' : 'task-deadline'}">${deadlineCountdown}</span>` : ''}
                </div>
                <div class="detail-item">
                    <label>Criada em</label>
                    <span>${this.formatDateTime(task.createdAt)}</span>
                </div>
                <div class="detail-item">
                    <label>Ultima alteracao</label>
                    <span>${task.updatedAt ? this.formatDateTime(task.updatedAt) : 'Nao alterada'}</span>
                </div>
                ${task.completedAt ? `
                <div class="detail-item">
                    <label>Concluida em</label>
                    <span>${this.formatDateTime(task.completedAt)}</span>
                </div>
                ` : ''}
            </div>

            ${task.notes ? `
            <div class="detail-section">
                <h4>Observacoes</h4>
                <p>${this.escapeHtml(task.notes)}</p>
            </div>
            ` : ''}

            <div class="detail-section">
                <h4>Historico</h4>
                <div class="history-list">
                    ${task.history.slice().reverse().map(h => `
                        <div class="history-item">
                            <div class="history-icon">
                                ${this.getHistoryIcon(h.action)}
                            </div>
                            <span class="history-text">${this.escapeHtml(h.message)}</span>
                            <span class="history-time">${this.formatDateTime(h.timestamp)}</span>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    renderDetailActions(task) {
        const isArchived = task.status === 'archived';
        const isCompleted = task.status === 'completed';

        return `
            <div class="detail-actions">
                <button class="detail-action-btn" data-action="edit">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                    </svg>
                    Editar
                </button>
                <button class="detail-action-btn" data-action="duplicate">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                    </svg>
                    Duplicar
                </button>
                <button class="detail-action-btn" data-action="copy">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                    </svg>
                    Copiar Texto
                </button>
                ${isArchived ? `
                <button class="detail-action-btn" data-action="restore">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
                        <path d="M3 3v5h5"/>
                    </svg>
                    Restaurar
                </button>
                ` : `
                <button class="detail-action-btn" data-action="archive">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="21 8 21 21 3 21 3 8"/>
                        <rect x="1" y="3" width="22" height="5"/>
                        <line x1="10" y1="12" x2="14" y2="12"/>
                    </svg>
                    Arquivar
                </button>
                `}
                <button class="detail-action-btn danger" data-action="delete">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="3 6 5 6 21 6"/>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                    </svg>
                    Excluir
                </button>
            </div>
        `;
    }

    handleDetailAction(e, taskId) {
        const action = e.currentTarget.dataset.action;
        this.closeDetailModal();

        switch (action) {
            case 'edit':
                this.openTaskModal(taskId);
                break;
            case 'duplicate':
                this.duplicateTask(taskId);
                break;
            case 'copy':
                this.copyTaskText(taskId);
                break;
            case 'archive':
                this.archiveTask(taskId);
                break;
            case 'restore':
                this.restoreTask(taskId);
                break;
            case 'delete':
                this.openDeleteModal(taskId);
                break;
        }
    }

    copyTaskText(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;

        const categoryLabels = {
            comercial: 'Comercial',
            operacional: 'Operacional',
            transportes: 'Transportes',
            armazem: 'Armazem',
            financeiro: 'Financeiro',
            cliente: 'Cliente',
            contratos: 'Contratos',
            propostas: 'Propostas',
            cotacoes: 'Cotacoes',
            outros: 'Outros'
        };

        const text = `Tarefa: ${task.title}
Categoria: ${categoryLabels[task.category]}
Prioridade: ${task.priority}
Descricao: ${task.description}
${task.notes ? 'Observacoes: ' + task.notes : ''}`;

        navigator.clipboard.writeText(text).then(() => {
            this.showToast('Texto copiado para a area de transferencia', 'success');
        }).catch(() => {
            this.showToast('Erro ao copiar texto', 'error');
        });
    }

    // ============================================
    // DELETE MODAL
    // ============================================

    openDeleteModal(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;

        this.taskToDelete = taskId;
        document.getElementById('deleteMessage').textContent = `Tem certeza que deseja excluir "${task.title}"?`;
        document.getElementById('deleteModal').classList.add('active');
    }

    closeDeleteModal() {
        document.getElementById('deleteModal').classList.remove('active');
        this.taskToDelete = null;
    }

    confirmDelete() {
        if (this.taskToDelete) {
            this.deleteTask(this.taskToDelete);
            this.closeDeleteModal();
        }
    }

    // ============================================
    // EXPORT/IMPORT MODAL
    // ============================================

    openExportModal() {
        document.getElementById('exportModal').classList.add('active');
    }

    closeExportModal() {
        document.getElementById('exportModal').classList.remove('active');
    }

    exportToJSON() {
        const data = {
            exportDate: new Date().toISOString(),
            version: '1.0',
            tasks: this.tasks
        };

        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        this.downloadBlob(blob, 'tarefas_backup.json');
        this.closeExportModal();
        this.showToast('Backup exportado com sucesso', 'success');
    }

    exportToCSV() {
        const headers = [
            'ID', 'Titulo', 'Descricao', 'Categoria', 'Prioridade', 'Responsavel',
            'Terceiro', 'Prazo Data', 'Prazo Hora', 'Status', 'Observacoes',
            'Favorito', 'Criado em', 'Atualizado em', 'Concluido em'
        ];

        const rows = this.tasks.map(task => [
            task.id,
            `"${task.title.replace(/"/g, '""')}"`,
            `"${task.description.replace(/"/g, '""')}"`,
            task.category,
            task.priority,
            task.responsible === 'me' ? 'Comigo' : 'Terceiro',
            task.thirdPartyName || '',
            task.deadlineDate || '',
            task.deadlineTime || '',
            task.status,
            `"${(task.notes || '').replace(/"/g, '""')}"`,
            task.starred ? 'Sim' : 'Nao',
            task.createdAt,
            task.updatedAt || '',
            task.completedAt || ''
        ]);

        const csvContent = [
            headers.join(';'),
            ...rows.map(r => r.join(';'))
        ].join('\n');

        const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8' });
        this.downloadBlob(blob, 'tarefas_export.csv');
        this.closeExportModal();
        this.showToast('CSV exportado com sucesso', 'success');
    }

    importFromJSON(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);

                // Validate structure
                if (!data.tasks || !Array.isArray(data.tasks)) {
                    throw new Error('Formato invalido');
                }

                // Validate each task
                const validTasks = data.tasks.filter(task => {
                    return task.id && task.title && task.description;
                });

                if (validTasks.length === 0) {
                    throw new Error('Nenhuma tarefa valida encontrada');
                }

                this.tasks = validTasks.map(task => ({
                    id: task.id || this.generateId(),
                    title: task.title,
                    description: task.description,
                    category: task.category || 'outros',
                    priority: task.priority || 'medium',
                    responsible: task.responsible || 'me',
                    thirdPartyName: task.thirdPartyName || '',
                    deadlineDate: task.deadlineDate || '',
                    deadlineTime: task.deadlineTime || '',
                    status: task.status || 'pending',
                    notes: task.notes || '',
                    starred: task.starred || false,
                    createdAt: task.createdAt || new Date().toISOString(),
                    updatedAt: task.updatedAt || null,
                    completedAt: task.completedAt || null,
                    history: task.history || [{
                        action: 'imported',
                        timestamp: new Date().toISOString(),
                        message: 'Tarefa importada'
                    }]
                }));

                this.storage.saveTasks(this.tasks);
                this.renderTasks();
                this.updateDashboard();
                this.closeExportModal();
                this.showToast(`${validTasks.length} tarefas importadas com sucesso`, 'success');
            } catch (error) {
                this.showToast('Erro ao importar arquivo: ' + error.message, 'error');
            }
        };
        reader.readAsText(file);
        event.target.value = ''; // Reset file input
    }

    downloadBlob(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    // ============================================
    // RENDERING
    // ============================================

    renderTasks() {
        const tasksList = document.getElementById('tasksList');
        const emptyState = document.getElementById('emptyState');

        // Apply filters and sorting
        let filteredTasks = this.applyFilters();
        filteredTasks = this.sortTasks(filteredTasks);

        if (filteredTasks.length === 0) {
            tasksList.innerHTML = '';
            emptyState.classList.remove('hidden');
            return;
        }

        emptyState.classList.add('hidden');
        tasksList.innerHTML = filteredTasks.map(task => this.renderTaskCard(task)).join('');

        // Add event listeners using delegation
        tasksList.querySelectorAll('.task-checkbox').forEach(checkbox => {
            checkbox.addEventListener('click', (e) => {
                const taskId = e.currentTarget.closest('.task-card').dataset.id;
                this.toggleComplete(taskId);
            });
        });

        tasksList.querySelectorAll('.task-card').forEach(card => {
            card.addEventListener('click', (e) => {
                if (e.target.closest('.task-checkbox') || e.target.closest('.action-btn')) return;
                this.openDetailModal(card.dataset.id);
            });
        });

        tasksList.querySelectorAll('.action-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const taskId = e.currentTarget.closest('.task-card').dataset.id;
                const action = e.currentTarget.dataset.action;

                switch (action) {
                    case 'star':
                        this.toggleStar(taskId);
                        break;
                    case 'edit':
                        this.openTaskModal(taskId);
                        break;
                    case 'delete':
                        this.openDeleteModal(taskId);
                        break;
                    case 'detail':
                        this.openDetailModal(taskId);
                        break;
                }
            });
        });
    }

    renderTaskCard(task) {
        const isCompleted = task.status === 'completed';
        const isOverdue = this.isTaskOverdue(task);
        const deadlineCountdown = this.getDeadlineCountdown(task);

        const categoryLabels = {
            comercial: 'Comercial',
            operacional: 'Operacional',
            transportes: 'Transportes',
            armazem: 'Armazem',
            financeiro: 'Financeiro',
            cliente: 'Cliente',
            contratos: 'Contratos',
            propostas: 'Propostas',
            cotacoes: 'Cotacoes',
            outros: 'Outros'
        };

        const statusLabels = {
            pending: 'Pendente',
            'in-progress': 'Em Andamento',
            waiting: 'Aguardando Terceiro',
            completed: 'Concluida',
            archived: 'Arquivada'
        };

        return `
            <div class="task-card ${isCompleted ? 'completed' : ''} ${isOverdue ? 'overdue' : ''} ${task.starred ? 'starred' : ''}" data-id="${task.id}">
                <div class="task-main">
                    <div class="task-checkbox ${isCompleted ? 'checked' : ''}" data-task="${task.id}">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                            <polyline points="20 6 9 17 4 12"/>
                        </svg>
                    </div>
                    <div class="task-info">
                        <div class="task-header">
                            <span class="task-title">${this.escapeHtml(task.title)}</span>
                        </div>
                        <p class="task-description">${this.escapeHtml(task.description)}</p>
                        <div class="task-meta">
                            <span class="badge badge-priority-${task.priority}">${task.priority}</span>
                            <span class="badge badge-category">${categoryLabels[task.category]}</span>
                            <span class="badge badge-status badge-status-${task.status}">${statusLabels[task.status]}</span>
                            ${task.deadlineDate ? `
                            <span class="task-deadline ${isOverdue ? 'overdue' : ''}">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                                    <line x1="16" y1="2" x2="16" y2="6"/>
                                    <line x1="8" y1="2" x2="8" y2="6"/>
                                    <line x1="3" y1="10" x2="21" y2="10"/>
                                </svg>
                                ${this.formatDate(task.deadlineDate)}${deadlineCountdown ? ' - ' + deadlineCountdown : ''}
                            </span>
                            ` : ''}
                            ${isCompleted && task.completedAt ? `
                            <span class="task-completed-info">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                                    <polyline points="22 4 12 14.01 9 11.01"/>
                                </svg>
                                Concluida em ${this.formatDateTime(task.completedAt)}
                            </span>
                            ` : ''}
                        </div>
                    </div>
                    <div class="task-actions">
                        <button class="action-btn star-btn ${task.starred ? 'active' : ''}" data-action="star" title="Favoritar">
                            <svg viewBox="0 0 24 24" fill="${task.starred ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
                                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                            </svg>
                        </button>
                        <button class="action-btn" data-action="edit" title="Editar">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                            </svg>
                        </button>
                        <button class="action-btn" data-action="delete" title="Excluir">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="3 6 5 6 21 6"/>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                            </svg>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    // ============================================
    // FILTERING AND SORTING
    // ============================================

    applyFilters() {
        return this.tasks.filter(task => {
            // Status filter
            if (this.filters.status && task.status !== this.filters.status) return false;

            // Priority filter
            if (this.filters.priority && task.priority !== this.filters.priority) return false;

            // Category filter
            if (this.filters.category && task.category !== this.filters.category) return false;

            // Responsible filter
            if (this.filters.responsible) {
                if (this.filters.responsible === 'me' && task.responsible !== 'me') return false;
                if (this.filters.responsible === 'third' && task.responsible !== 'third') return false;
            }

            // Period filter
            if (this.filters.period) {
                const taskDate = new Date(task.createdAt);
                const now = new Date();
                const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

                switch (this.filters.period) {
                    case 'today':
                        if (taskDate < today) return false;
                        break;
                    case 'week':
                        const weekStart = new Date(today);
                        weekStart.setDate(weekStart.getDate() - weekStart.getDay());
                        if (taskDate < weekStart) return false;
                        break;
                    case 'month':
                        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
                        if (taskDate < monthStart) return false;
                        break;
                    case 'custom':
                        if (this.filters.dateFrom && taskDate < this.filters.dateFrom) return false;
                        if (this.filters.dateTo && taskDate > this.filters.dateTo) return false;
                        break;
                }
            }

            // Search filter
            if (this.filters.search) {
                const search = this.filters.search.toLowerCase();
                const searchFields = [
                    task.title,
                    task.description,
                    task.category,
                    task.responsible === 'third' ? task.thirdPartyName : ''
                ].join(' ').toLowerCase();

                if (!searchFields.includes(search)) return false;
            }

            return true;
        });
    }

    sortTasks(tasks) {
        const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
        const statusOrder = {
            pending: 0,
            'in-progress': 1,
            waiting: 2,
            completed: 3,
            archived: 4
        };

        return tasks.sort((a, b) => {
            // First, sort starred tasks
            if (a.starred !== b.starred) {
                return a.starred ? -1 : 1;
            }

            // Then by status
            const statusDiff = statusOrder[a.status] - statusOrder[b.status];
            if (statusDiff !== 0) return statusDiff;

            // For pending tasks, sort by priority
            if (a.status === 'pending' && b.status === 'pending') {
                const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
                if (priorityDiff !== 0) return priorityDiff;
            }

            // Then by creation date (most recent first)
            return new Date(b.createdAt) - new Date(a.createdAt);
        });
    }

    toggleClearSearch() {
        const clearBtn = document.getElementById('clearSearch');
        const searchInput = document.getElementById('searchInput');
        if (searchInput.value) {
            clearBtn.style.display = 'block';
        } else {
            clearBtn.style.display = 'none';
        }
    }

    // ============================================
    // DASHBOARD UPDATE
    // ============================================

    updateDashboard() {
        const total = this.tasks.length;
        const pendingMe = this.tasks.filter(t => t.status === 'pending' && t.responsible === 'me').length;
        const pendingThird = this.tasks.filter(t => t.status === 'pending' && t.responsible === 'third').length;
        const inProgress = this.tasks.filter(t => t.status === 'in-progress').length;
        const waiting = this.tasks.filter(t => t.status === 'waiting').length;
        const completedToday = this.tasks.filter(t => {
            if (t.status !== 'completed' || !t.completedAt) return false;
            const completedDate = new Date(t.completedAt);
            const today = new Date();
            return completedDate.toDateString() === today.toDateString();
        }).length;
        const overdue = this.tasks.filter(t => this.isTaskOverdue(t)).length;
        const completed = this.tasks.filter(t => t.status === 'completed').length;
        const rate = total > 0 ? Math.round((completed / total) * 100) : 0;

        document.getElementById('statTotal').textContent = total;
        document.getElementById('statPendingMe').textContent = pendingMe;
        document.getElementById('statPendingThird').textContent = pendingThird;
        document.getElementById('statInProgress').textContent = inProgress;
        document.getElementById('statWaiting').textContent = waiting;
        document.getElementById('statCompletedToday').textContent = completedToday;
        document.getElementById('statOverdue').textContent = overdue;
        document.getElementById('statRate').textContent = rate + '%';

        // Progress bar
        document.getElementById('progressBar').style.width = rate + '%';
        document.getElementById('progressText').textContent = `${completed} de ${total} concluidas`;
    }

    // ============================================
    // UTILITY FUNCTIONS
    // ============================================

    generateId() {
        return 'task_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    formatDate(dateStr) {
        if (!dateStr) return '';
        const date = new Date(dateStr + 'T00:00:00');
        return date.toLocaleDateString('pt-BR');
    }

    formatDateTime(dateStr) {
        if (!dateStr) return '';
        const date = new Date(dateStr);
        return date.toLocaleDateString('pt-BR') + ' ' + date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    isTaskOverdue(task) {
        if (task.status === 'completed' || task.status === 'archived') return false;
        if (!task.deadlineDate) return false;

        const deadline = new Date(task.deadlineDate + 'T' + (task.deadlineTime || '23:59'));
        return deadline < new Date();
    }

    getDeadlineCountdown(task) {
        if (!task.deadlineDate) return '';
        if (task.status === 'completed' || task.status === 'archived') return '';

        const deadline = new Date(task.deadlineDate + 'T' + (task.deadlineTime || '23:59'));
        const now = new Date();
        const diff = deadline - now;

        if (diff < 0) {
            // Overdue
            const absDiff = Math.abs(diff);
            const hours = Math.floor(absDiff / (1000 * 60 * 60));
            const days = Math.floor(hours / 24);

            if (days > 0) {
                return `Atrasada ha ${days} dia${days > 1 ? 's' : ''}`;
            } else if (hours > 0) {
                return `Atrasada ha ${hours} hora${hours > 1 ? 's' : ''}`;
            } else {
                const minutes = Math.floor(absDiff / (1000 * 60));
                return `Atrasada ha ${minutes} minuto${minutes > 1 ? 's' : ''}`;
            }
        } else {
            // Not overdue yet
            const hours = Math.floor(diff / (1000 * 60 * 60));
            const days = Math.floor(hours / 24);

            if (days > 0) {
                return `Faltam ${days} dia${days > 1 ? 's' : ''}`;
            } else if (hours > 0) {
                return `Faltam ${hours} hora${hours > 1 ? 's' : ''}`;
            } else {
                const minutes = Math.floor(diff / (1000 * 60));
                return `Faltam ${minutes} minuto${minutes > 1 ? 's' : ''}`;
            }
        }
    }

    getHistoryIcon(action) {
        switch (action) {
            case 'created':
                return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>';
            case 'edited':
                return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>';
            case 'completed':
                return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><polyline points="20 6 9 17 4 12"/></svg>';
            case 'archived':
                return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5"/></svg>';
            case 'restored':
                return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>';
            case 'reopened':
                return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="9" y1="9" x2="15" y2="15"/><line x1="15" y1="9" x2="9" y2="15"/></svg>';
            default:
                return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><circle cx="12" cy="12" r="10"/></svg>';
        }
    }

    // ============================================
    // TOAST NOTIFICATIONS
    // ============================================

    showToast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;

        const icons = {
            success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
            error: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
            warning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
            info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>'
        };

        toast.innerHTML = `
            <div class="toast-icon">${icons[type]}</div>
            <span class="toast-message">${this.escapeHtml(message)}</span>
        `;

        container.appendChild(toast);

        // Auto remove after 3 seconds
        setTimeout(() => {
            toast.classList.add('removing');
            setTimeout(() => {
                toast.remove();
            }, 300);
        }, 3000);
    }
}

// ============================================
// INITIALIZE APPLICATION
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    window.taskManager = new TaskManager();
});
