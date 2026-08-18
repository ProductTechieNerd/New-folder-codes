/**
 * TaskPulse Todo App Dashboard Logic
 * Handles state management, webstorage (localStorage) persistence, UI rendering,
 * search/filter/sort operations, modal dialogs, and JSON export/import.
 */

const STORAGE_KEY = 'taskpulse_todo_data_v1';

// Seed sample tasks for first-time visitors
const DEFAULT_TASKS = [
  {
    id: 'task-101',
    title: 'Finalize Q3 Dashboard Wireframes',
    description: 'Complete user flow mockups and share with product team for design review.',
    category: 'Work',
    priority: 'high',
    dueDate: getRelativeDateOffset(1),
    completed: false,
    createdAt: Date.now() - 86400000 * 2
  },
  {
    id: 'task-102',
    title: '30-Min Evening Cardio & Stretching',
    description: 'Daily outdoor jog or light home exercise session.',
    category: 'Health',
    priority: 'medium',
    dueDate: getRelativeDateOffset(0),
    completed: false,
    createdAt: Date.now() - 86400000 * 1
  },
  {
    id: 'task-103',
    title: 'Weekly Grocery Essentials',
    description: 'Buy fresh vegetables, fruits, almond milk, and whole wheat bread.',
    category: 'Shopping',
    priority: 'low',
    dueDate: getRelativeDateOffset(-1),
    completed: true,
    createdAt: Date.now() - 86400000 * 3
  },
  {
    id: 'task-104',
    title: 'Review Monthly Budget & Subscriptions',
    description: 'Audit bank statement and cancel unused cloud service subscriptions.',
    category: 'Finance',
    priority: 'high',
    dueDate: getRelativeDateOffset(3),
    completed: false,
    createdAt: Date.now() - 3600000 * 5
  },
  {
    id: 'task-105',
    title: 'Read Chapter 4 of Architecture Patterns',
    description: 'Take notes on modular design and decoupling state components.',
    category: 'Personal',
    priority: 'low',
    dueDate: getRelativeDateOffset(5),
    completed: true,
    createdAt: Date.now() - 86400000 * 4
  }
];

// Helper to calculate date offsets in YYYY-MM-DD format
function getRelativeDateOffset(daysOffset) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

class TodoDashboardApp {
  constructor() {
    this.tasks = [];
    this.currentStatusFilter = 'all';
    this.currentCategoryFilter = 'all';
    this.currentPriorityFilter = 'all';
    this.currentSortOption = 'created-desc';
    this.searchQuery = '';

    // DOM Element References
    this.tasksListEl = document.getElementById('tasks-list');
    this.emptyStateEl = document.getElementById('empty-state');
    this.emptyTitleEl = document.getElementById('empty-title');
    this.emptyDescEl = document.getElementById('empty-desc');
    this.listCountInfoEl = document.getElementById('list-count-info');

    // Metrics DOM Elements
    this.statTotalEl = document.getElementById('stat-total');
    this.statPendingEl = document.getElementById('stat-pending');
    this.statCompletedEl = document.getElementById('stat-completed');
    this.statHighEl = document.getElementById('stat-high');
    this.statProgressTextEl = document.getElementById('stat-progress-text');
    this.statProgressFillEl = document.getElementById('stat-progress-fill');

    // Controls & Form DOM Elements
    this.searchInputEl = document.getElementById('input-search');
    this.clearSearchBtn = document.getElementById('btn-clear-search');
    this.categorySelectEl = document.getElementById('select-category');
    this.prioritySelectEl = document.getElementById('select-priority');
    this.sortSelectEl = document.getElementById('select-sort');
    this.statusTabBtns = document.querySelectorAll('.tab-btn');
    this.clearCompletedBtn = document.getElementById('btn-clear-completed');

    // Modal DOM Elements
    this.modalOverlayEl = document.getElementById('task-modal');
    this.modalTitleEl = document.getElementById('modal-title');
    this.taskFormEl = document.getElementById('task-form');
    this.taskIdInputEl = document.getElementById('task-id');
    this.taskTitleInputEl = document.getElementById('task-title-input');
    this.taskCategoryInputEl = document.getElementById('task-category-input');
    this.taskPriorityInputEl = document.getElementById('task-priority-input');
    this.taskDueInputEl = document.getElementById('task-due-input');
    this.taskDescInputEl = document.getElementById('task-desc-input');
    this.btnOpenModalEl = document.getElementById('btn-open-modal');
    this.btnCloseModalEl = document.getElementById('btn-close-modal');
    this.btnCancelModalEl = document.getElementById('btn-cancel-modal');
    this.btnEmptyAddEl = document.getElementById('btn-empty-add');

    // Export / Import DOM Elements
    this.btnExportEl = document.getElementById('btn-export');
    this.btnImportTriggerEl = document.getElementById('btn-import-trigger');
    this.fileImportEl = document.getElementById('file-import');

    this.init();
  }

  init() {
    this.loadTasks();
    this.attachEventListeners();
    this.render();
  }

  // WebStorage Persistence
  loadTasks() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.tasks = JSON.parse(stored);
      } else {
        this.tasks = [...DEFAULT_TASKS];
        this.saveTasks();
      }
    } catch (e) {
      console.error('Failed to load tasks from localStorage:', e);
      this.tasks = [...DEFAULT_TASKS];
    }
  }

  saveTasks() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.tasks));
    } catch (e) {
      console.error('Failed to save tasks to localStorage:', e);
    }
  }

  // Event Listeners Initialization
  attachEventListeners() {
    // Search
    this.searchInputEl.addEventListener('input', (e) => {
      this.searchQuery = e.target.value.trim().toLowerCase();
      this.clearSearchBtn.style.display = this.searchQuery ? 'block' : 'none';
      this.render();
    });

    this.clearSearchBtn.addEventListener('click', () => {
      this.searchInputEl.value = '';
      this.searchQuery = '';
      this.clearSearchBtn.style.display = 'none';
      this.render();
    });

    // Filters & Sorting
    this.statusTabBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        this.statusTabBtns.forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        this.currentStatusFilter = e.target.getAttribute('data-status');
        this.render();
      });
    });

    this.categorySelectEl.addEventListener('change', (e) => {
      this.currentCategoryFilter = e.target.value;
      this.render();
    });

    this.prioritySelectEl.addEventListener('change', (e) => {
      this.currentPriorityFilter = e.target.value;
      this.render();
    });

    this.sortSelectEl.addEventListener('change', (e) => {
      this.currentSortOption = e.target.value;
      this.render();
    });

    // Bulk Actions
    this.clearCompletedBtn.addEventListener('click', () => {
      if (confirm('Are you sure you want to delete all completed tasks?')) {
        this.tasks = this.tasks.filter(t => !t.completed);
        this.saveTasks();
        this.render();
      }
    });

    // Modal Actions
    this.btnOpenModalEl.addEventListener('click', () => this.openModal());
    this.btnEmptyAddEl.addEventListener('click', () => this.openModal());
    this.btnCloseModalEl.addEventListener('click', () => this.closeModal());
    this.btnCancelModalEl.addEventListener('click', () => this.closeModal());

    this.modalOverlayEl.addEventListener('click', (e) => {
      if (e.target === this.modalOverlayEl) {
        this.closeModal();
      }
    });

    // Form Submission (Create / Edit Task)
    this.taskFormEl.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleFormSubmit();
    });

    // Export & Import
    this.btnExportEl.addEventListener('click', () => this.exportJSON());
    this.btnImportTriggerEl.addEventListener('click', () => this.fileImportEl.click());
    this.fileImportEl.addEventListener('change', (e) => this.importJSON(e));
  }

  // Filter & Sort Logic
  getFilteredTasks() {
    return this.tasks.filter(task => {
      // Status Filter
      if (this.currentStatusFilter === 'active' && task.completed) return false;
      if (this.currentStatusFilter === 'completed' && !task.completed) return false;

      // Category Filter
      if (this.currentCategoryFilter !== 'all' && task.category !== this.currentCategoryFilter) return false;

      // Priority Filter
      if (this.currentPriorityFilter !== 'all' && task.priority !== this.currentPriorityFilter) return false;

      // Search Query
      if (this.searchQuery) {
        const titleMatch = task.title.toLowerCase().includes(this.searchQuery);
        const descMatch = (task.description || '').toLowerCase().includes(this.searchQuery);
        if (!titleMatch && !descMatch) return false;
      }

      return true;
    }).sort((a, b) => {
      // Sorting
      if (this.currentSortOption === 'created-desc') {
        return b.createdAt - a.createdAt;
      }
      if (this.currentSortOption === 'created-asc') {
        return a.createdAt - b.createdAt;
      }
      if (this.currentSortOption === 'due-asc') {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate) - new Date(b.dueDate);
      }
      if (this.currentSortOption === 'priority-desc') {
        const weights = { high: 3, medium: 2, low: 1 };
        return (weights[b.priority] || 0) - (weights[a.priority] || 0);
      }
      return 0;
    });
  }

  // Render Dashboard
  render() {
    this.renderStats();
    const filteredTasks = this.getFilteredTasks();

    this.listCountInfoEl.textContent = `Showing ${filteredTasks.length} of ${this.tasks.length} total tasks`;

    if (filteredTasks.length === 0) {
      this.tasksListEl.style.display = 'none';
      this.emptyStateEl.style.display = 'flex';
      if (this.tasks.length === 0) {
        this.emptyTitleEl.textContent = 'No tasks yet';
        this.emptyDescEl.textContent = 'Create your first task to start organizing your workflow.';
      } else {
        this.emptyTitleEl.textContent = 'No matching tasks';
        this.emptyDescEl.textContent = 'Try adjusting your search or filter settings.';
      }
    } else {
      this.emptyStateEl.style.display = 'none';
      this.tasksListEl.style.display = 'flex';
      this.tasksListEl.innerHTML = filteredTasks.map(task => this.createTaskCardHTML(task)).join('');
      this.attachCardEventListeners();
    }
  }

  // Render Metrics Header Banner
  renderStats() {
    const total = this.tasks.length;
    const completed = this.tasks.filter(t => t.completed).length;
    const pending = total - completed;
    const highPriority = this.tasks.filter(t => !t.completed && t.priority === 'high').length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

    this.statTotalEl.textContent = total;
    this.statPendingEl.textContent = pending;
    this.statCompletedEl.textContent = completed;
    this.statHighEl.textContent = highPriority;
    this.statProgressTextEl.textContent = `${percent}%`;
    this.statProgressFillEl.style.width = `${percent}%`;
  }

  // Task Card HTML Generator
  createTaskCardHTML(task) {
    const isCompleted = task.completed;
    const dueDateBadge = this.getDueDateBadgeHTML(task.dueDate, isCompleted);
    const categoryName = task.category || 'Other';
    const priority = task.priority || 'medium';

    return `
      <div class="task-card ${isCompleted ? 'is-completed' : ''}" data-id="${task.id}">
        <label class="checkbox-container" title="${isCompleted ? 'Mark active' : 'Mark completed'}">
          <input type="checkbox" class="task-checkbox" ${isCompleted ? 'checked' : ''}>
          <span class="checkmark"></span>
        </label>

        <div class="task-details">
          <div class="task-header">
            <span class="task-title">${escapeHTML(task.title)}</span>
          </div>

          ${task.description ? `<p class="task-description">${escapeHTML(task.description)}</p>` : ''}

          <div class="task-meta">
            <span class="badge priority-badge ${priority}">${priority}</span>
            <span class="badge category-badge">${escapeHTML(categoryName)}</span>
            ${dueDateBadge}
          </div>
        </div>

        <div class="task-actions">
          <button class="icon-btn edit-btn" title="Edit task">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
            </svg>
          </button>
          <button class="icon-btn delete-btn" title="Delete task">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            </svg>
          </button>
        </div>
      </div>
    `;
  }

  // Calculate Due Date status (overdue, due today, or formatted date)
  getDueDateBadgeHTML(dueDateStr, isCompleted) {
    if (!dueDateStr) return '';

    const todayStr = getRelativeDateOffset(0);
    const isOverdue = !isCompleted && dueDateStr < todayStr;
    const isDueToday = !isCompleted && dueDateStr === todayStr;

    let badgeClass = 'due-badge';
    let label = formatDate(dueDateStr);

    if (isOverdue) {
      badgeClass += ' overdue';
      label = `Overdue (${label})`;
    } else if (isDueToday) {
      badgeClass += ' due-today';
      label = `Due Today`;
    }

    return `
      <span class="${badgeClass}">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"></circle>
          <polyline points="12 6 12 12 16 14"></polyline>
        </svg>
        ${label}
      </span>
    `;
  }

  // Dynamic Event Attachment on Cards
  attachCardEventListeners() {
    const cards = this.tasksListEl.querySelectorAll('.task-card');
    cards.forEach(card => {
      const id = card.getAttribute('data-id');

      // Checkbox Toggle
      const checkbox = card.querySelector('.task-checkbox');
      if (checkbox) {
        checkbox.addEventListener('change', () => {
          this.toggleTask(id);
        });
      }

      // Edit Button
      const editBtn = card.querySelector('.edit-btn');
      if (editBtn) {
        editBtn.addEventListener('click', () => {
          this.openModal(id);
        });
      }

      // Delete Button
      const deleteBtn = card.querySelector('.delete-btn');
      if (deleteBtn) {
        deleteBtn.addEventListener('click', () => {
          this.deleteTask(id);
        });
      }
    });
  }

  // Task Lifecycle Mutations
  toggleTask(id) {
    const task = this.tasks.find(t => t.id === id);
    if (task) {
      task.completed = !task.completed;
      this.saveTasks();
      this.render();
    }
  }

  deleteTask(id) {
    this.tasks = this.tasks.filter(t => t.id !== id);
    this.saveTasks();
    this.render();
  }

  // Modal Handling
  openModal(taskId = null) {
    if (taskId) {
      const task = this.tasks.find(t => t.id === taskId);
      if (!task) return;
      this.modalTitleEl.textContent = 'Edit Task';
      this.taskIdInputEl.value = task.id;
      this.taskTitleInputEl.value = task.title;
      this.taskCategoryInputEl.value = task.category || 'Work';
      this.taskPriorityInputEl.value = task.priority || 'medium';
      this.taskDueInputEl.value = task.dueDate || '';
      this.taskDescInputEl.value = task.description || '';
    } else {
      this.modalTitleEl.textContent = 'New Task';
      this.taskFormEl.reset();
      this.taskIdInputEl.value = '';
      this.taskCategoryInputEl.value = 'Work';
      this.taskPriorityInputEl.value = 'medium';
    }
    this.modalOverlayEl.style.display = 'flex';
    this.taskTitleInputEl.focus();
  }

  closeModal() {
    this.modalOverlayEl.style.display = 'none';
    this.taskFormEl.reset();
    this.taskIdInputEl.value = '';
  }

  handleFormSubmit() {
    const id = this.taskIdInputEl.value;
    const title = this.taskTitleInputEl.value.trim();
    const category = this.taskCategoryInputEl.value;
    const priority = this.taskPriorityInputEl.value;
    const dueDate = this.taskDueInputEl.value;
    const description = this.taskDescInputEl.value.trim();

    if (!title) return;

    if (id) {
      // Edit existing
      const task = this.tasks.find(t => t.id === id);
      if (task) {
        task.title = title;
        task.category = category;
        task.priority = priority;
        task.dueDate = dueDate;
        task.description = description;
      }
    } else {
      // Add new
      const newTask = {
        id: 'task-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
        title,
        category,
        priority,
        dueDate,
        description,
        completed: false,
        createdAt: Date.now()
      };
      this.tasks.unshift(newTask);
    }

    this.saveTasks();
    this.closeModal();
    this.render();
  }

  // Backup Data Operations
  exportJSON() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(this.tasks, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `taskpulse_backup_${getRelativeDateOffset(0)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  }

  importJSON(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const importedTasks = JSON.parse(e.target.result);
        if (Array.isArray(importedTasks)) {
          this.tasks = importedTasks;
          this.saveTasks();
          this.render();
          alert('Tasks successfully imported!');
        } else {
          alert('Invalid file format. Expected a JSON array of tasks.');
        }
      } catch (err) {
        alert('Failed to parse JSON file.');
      }
      this.fileImportEl.value = '';
    };
    reader.readAsText(file);
  }
}

// Helper Utilities
function escapeHTML(str) {
  if (!str) return '';
  return str.replace(/[&<>"']/g, function(m) {
    return {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    }[m];
  });
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const m = parseInt(parts[1], 10) - 1;
  const d = parseInt(parts[2], 10);
  return `${months[m]} ${d}`;
}

// Instantiate App on DOM Ready
document.addEventListener('DOMContentLoaded', () => {
  window.todoApp = new TodoDashboardApp();
});
