// Task Manager Application
class TaskManager {
    constructor() {
        this.tasks = this.loadTasks();
        this.draggedTask = null;
        this.editingTask = null;
        
        this.initializeElements();
        this.bindEvents();
        this.renderTasks();
        this.updateStatistics();
    }

    // Initialize DOM elements
    initializeElements() {
        this.taskInput = document.getElementById('taskInput');
        this.prioritySelect = document.getElementById('prioritySelect');
        this.addTaskBtn = document.getElementById('addTaskBtn');
        this.priorityFilter = document.getElementById('priorityFilter');
        this.clearCompletedBtn = document.getElementById('clearCompletedBtn');
        this.clearAllBtn = document.getElementById('clearAllBtn');
        
        this.todoList = document.getElementById('todoList');
        this.inProgressList = document.getElementById('inProgressList');
        this.completedList = document.getElementById('completedList');
        
        this.totalTasksEl = document.getElementById('totalTasks');
        this.completedTasksEl = document.getElementById('completedTasks');
        this.pendingTasksEl = document.getElementById('pendingTasks');
        
        this.todoCountEl = document.getElementById('todoCount');
        this.inProgressCountEl = document.getElementById('inProgressCount');
        this.completedCountEl = document.getElementById('completedCount');
        
        this.taskTemplate = document.getElementById('taskTemplate');
    }

    // Bind event listeners
    bindEvents() {
        // Add task events
        this.addTaskBtn.addEventListener('click', () => this.addTask());
        this.taskInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addTask();
        });

        // Filter events
        this.priorityFilter.addEventListener('change', () => this.renderTasks());

        // Clear events
        this.clearCompletedBtn.addEventListener('click', () => this.clearCompletedTasks());
        this.clearAllBtn.addEventListener('click', () => this.clearAllTasks());

        // Drag and drop events for task lists
        [this.todoList, this.inProgressList, this.completedList].forEach(list => {
            list.addEventListener('dragover', this.handleDragOver.bind(this));
            list.addEventListener('drop', this.handleDrop.bind(this));
            list.addEventListener('dragenter', this.handleDragEnter.bind(this));
            list.addEventListener('dragleave', this.handleDragLeave.bind(this));
        });
    }

    // Generate unique ID for tasks
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    // Add new task
    addTask() {
        const text = this.taskInput.value.trim();
        if (!text) {
            this.showNotification('Please enter a task description', 'error');
            return;
        }

        const task = {
            id: this.generateId(),
            text: text,
            priority: this.prioritySelect.value,
            status: 'todo',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        this.tasks.push(task);
        this.saveTasks();
        this.renderTasks();
        this.updateStatistics();
        
        // Clear input
        this.taskInput.value = '';
        this.taskInput.focus();
        
        this.showNotification('Task added successfully!', 'success');
    }

    // Edit task
    editTask(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;

        const newText = prompt('Edit task:', task.text);
        if (newText !== null && newText.trim() !== '') {
            task.text = newText.trim();
            task.updatedAt = new Date().toISOString();
            this.saveTasks();
            this.renderTasks();
            this.showNotification('Task updated successfully!', 'success');
        }
    }

    // Delete task
    deleteTask(taskId) {
        if (confirm('Are you sure you want to delete this task?')) {
            this.tasks = this.tasks.filter(t => t.id !== taskId);
            this.saveTasks();
            this.renderTasks();
            this.updateStatistics();
            this.showNotification('Task deleted successfully!', 'success');
        }
    }

    // Move task to different status
    moveTask(taskId, newStatus) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            task.status = newStatus;
            task.updatedAt = new Date().toISOString();
            this.saveTasks();
            this.renderTasks();
            this.updateStatistics();
        }
    }

    // Clear completed tasks
    clearCompletedTasks() {
        const completedCount = this.tasks.filter(t => t.status === 'completed').length;
        if (completedCount === 0) {
            this.showNotification('No completed tasks to clear', 'info');
            return;
        }

        if (confirm(`Are you sure you want to delete ${completedCount} completed task(s)?`)) {
            this.tasks = this.tasks.filter(t => t.status !== 'completed');
            this.saveTasks();
            this.renderTasks();
            this.updateStatistics();
            this.showNotification('Completed tasks cleared!', 'success');
        }
    }

    // Clear all tasks
    clearAllTasks() {
        if (this.tasks.length === 0) {
            this.showNotification('No tasks to clear', 'info');
            return;
        }

        if (confirm(`Are you sure you want to delete all ${this.tasks.length} task(s)?`)) {
            this.tasks = [];
            this.saveTasks();
            this.renderTasks();
            this.updateStatistics();
            this.showNotification('All tasks cleared!', 'success');
        }
    }

    // Render tasks in their respective columns
    renderTasks() {
        const filter = this.priorityFilter.value;
        
        // Clear all lists
        this.todoList.innerHTML = '';
        this.inProgressList.innerHTML = '';
        this.completedList.innerHTML = '';

        // Filter tasks based on priority
        const filteredTasks = filter === 'all' 
            ? this.tasks 
            : this.tasks.filter(task => task.priority === filter);

        // Group tasks by status
        const tasksByStatus = {
            todo: filteredTasks.filter(t => t.status === 'todo'),
            'in-progress': filteredTasks.filter(t => t.status === 'in-progress'),
            completed: filteredTasks.filter(t => t.status === 'completed')
        };

        // Render tasks in each column
        tasksByStatus.todo.forEach(task => {
            this.todoList.appendChild(this.createTaskElement(task));
        });

        tasksByStatus['in-progress'].forEach(task => {
            this.inProgressList.appendChild(this.createTaskElement(task));
        });

        tasksByStatus.completed.forEach(task => {
            this.completedList.appendChild(this.createTaskElement(task));
        });

        // Update column counts
        this.updateColumnCounts();
    }

    // Create task element from template
    createTaskElement(task) {
        const template = this.taskTemplate.content.cloneNode(true);
        const taskElement = template.querySelector('.task-item');
        
        taskElement.dataset.taskId = task.id;
        taskElement.querySelector('.task-text').textContent = task.text;
        taskElement.querySelector('.priority-badge').textContent = task.priority;
        taskElement.querySelector('.priority-badge').className = `priority-badge ${task.priority}`;
        taskElement.querySelector('.task-date').textContent = this.formatDate(task.createdAt);

        // Add event listeners
        taskElement.addEventListener('dragstart', this.handleDragStart.bind(this));
        taskElement.addEventListener('dragend', this.handleDragEnd.bind(this));
        
        taskElement.querySelector('.edit-btn').addEventListener('click', () => {
            this.editTask(task.id);
        });
        
        taskElement.querySelector('.delete-btn').addEventListener('click', () => {
            this.deleteTask(task.id);
        });

        return taskElement;
    }

    // Update column task counts
    updateColumnCounts() {
        const filter = this.priorityFilter.value;
        const filteredTasks = filter === 'all' 
            ? this.tasks 
            : this.tasks.filter(task => task.priority === filter);

        this.todoCountEl.textContent = filteredTasks.filter(t => t.status === 'todo').length;
        this.inProgressCountEl.textContent = filteredTasks.filter(t => t.status === 'in-progress').length;
        this.completedCountEl.textContent = filteredTasks.filter(t => t.status === 'completed').length;
    }

    // Update statistics
    updateStatistics() {
        const total = this.tasks.length;
        const completed = this.tasks.filter(t => t.status === 'completed').length;
        const pending = total - completed;

        this.totalTasksEl.textContent = total;
        this.completedTasksEl.textContent = completed;
        this.pendingTasksEl.textContent = pending;

        // Animate numbers
        this.animateNumber(this.totalTasksEl);
        this.animateNumber(this.completedTasksEl);
        this.animateNumber(this.pendingTasksEl);
    }

    // Animate number changes
    animateNumber(element) {
        element.style.transform = 'scale(1.2)';
        element.style.color = 'var(--primary-color)';
        setTimeout(() => {
            element.style.transform = 'scale(1)';
            element.style.color = '';
        }, 200);
    }

    // Drag and drop handlers
    handleDragStart(e) {
        this.draggedTask = e.target;
        e.target.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/html', e.target.outerHTML);
    }

    handleDragEnd(e) {
        e.target.classList.remove('dragging');
        this.draggedTask = null;
    }

    handleDragOver(e) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
    }

    handleDragEnter(e) {
        e.preventDefault();
        e.target.classList.add('drag-over');
    }

    handleDragLeave(e) {
        e.target.classList.remove('drag-over');
    }

    handleDrop(e) {
        e.preventDefault();
        e.target.classList.remove('drag-over');
        
        if (this.draggedTask) {
            const taskId = this.draggedTask.dataset.taskId;
            const newStatus = e.target.dataset.status;
            
            if (newStatus && taskId) {
                this.moveTask(taskId, newStatus);
                this.showNotification('Task moved successfully!', 'success');
            }
        }
    }

    // Format date for display
    formatDate(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const diffTime = Math.abs(now - date);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays === 1) {
            return 'Today';
        } else if (diffDays === 2) {
            return 'Yesterday';
        } else if (diffDays <= 7) {
            return `${diffDays - 1} days ago`;
        } else {
            return date.toLocaleDateString();
        }
    }

    // Show notification
    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        // Style notification
        Object.assign(notification.style, {
            position: 'fixed',
            top: '20px',
            right: '20px',
            padding: '12px 20px',
            borderRadius: '8px',
            color: 'white',
            fontWeight: '500',
            zIndex: '1000',
            transform: 'translateX(100%)',
            transition: 'transform 0.3s ease',
            maxWidth: '300px',
            wordWrap: 'break-word'
        });

        // Set background color based on type
        const colors = {
            success: '#48bb78',
            error: '#f56565',
            info: '#4299e1',
            warning: '#ed8936'
        };
        notification.style.backgroundColor = colors[type] || colors.info;

        // Add to DOM
        document.body.appendChild(notification);

        // Animate in
        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
        }, 100);

        // Remove after delay
        setTimeout(() => {
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }

    // Local storage methods
    saveTasks() {
        try {
            localStorage.setItem('taskManagerTasks', JSON.stringify(this.tasks));
        } catch (error) {
            console.error('Error saving tasks:', error);
            this.showNotification('Error saving tasks', 'error');
        }
    }

    loadTasks() {
        try {
            const saved = localStorage.getItem('taskManagerTasks');
            return saved ? JSON.parse(saved) : this.getDefaultTasks();
        } catch (error) {
            console.error('Error loading tasks:', error);
            return this.getDefaultTasks();
        }
    }

    // Default tasks for demo
    getDefaultTasks() {
        return [
            {
                id: 'demo1',
                text: 'Welcome to your Personal Task Manager!',
                priority: 'high',
                status: 'todo',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: 'demo2',
                text: 'Try dragging tasks between columns',
                priority: 'medium',
                status: 'in-progress',
                createdAt: new Date(Date.now() - 86400000).toISOString(),
                updatedAt: new Date(Date.now() - 86400000).toISOString()
            },
            {
                id: 'demo3',
                text: 'Edit or delete tasks using the action buttons',
                priority: 'low',
                status: 'completed',
                createdAt: new Date(Date.now() - 172800000).toISOString(),
                updatedAt: new Date(Date.now() - 172800000).toISOString()
            }
        ];
    }
}

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + Enter to add task
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        document.getElementById('addTaskBtn').click();
    }
    
    // Escape to clear input
    if (e.key === 'Escape') {
        document.getElementById('taskInput').value = '';
        document.getElementById('taskInput').blur();
    }
});

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Add loading animation
    document.body.style.opacity = '0';
    document.body.style.transition = 'opacity 0.5s ease';
    
    setTimeout(() => {
        document.body.style.opacity = '1';
        new TaskManager();
    }, 100);
});

// Add some visual feedback for interactions
document.addEventListener('click', (e) => {
    // Add ripple effect to buttons
    if (e.target.tagName === 'BUTTON') {
        const button = e.target;
        const ripple = document.createElement('span');
        const rect = button.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const x = e.clientX - rect.left - size / 2;
        const y = e.clientY - rect.top - size / 2;
        
        ripple.style.cssText = `
            position: absolute;
            width: ${size}px;
            height: ${size}px;
            left: ${x}px;
            top: ${y}px;
            background: rgba(255, 255, 255, 0.3);
            border-radius: 50%;
            transform: scale(0);
            animation: ripple 0.6s linear;
            pointer-events: none;
        `;
        
        button.style.position = 'relative';
        button.style.overflow = 'hidden';
        button.appendChild(ripple);
        
        setTimeout(() => {
            if (ripple.parentNode) {
                ripple.parentNode.removeChild(ripple);
            }
        }, 600);
    }
});

// Add ripple animation
const style = document.createElement('style');
style.textContent = `
    @keyframes ripple {
        to {
            transform: scale(4);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

