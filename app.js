/**
 * ===================================
 * TO-DO APP WITH TEXTDB BACKEND
 * ===================================
 *
 * This file contains ALL the JavaScript logic for our to-do application.
 * It uses the TextDB library for data persistence.
 *
 * Read through the comments to understand each part!
 */

// Import the TextDB library (internal ES6 module)
import { setup, load, save, getId, setId, generateId, slugify, updateUrl } from 'https://merinm488.github.io/packages/textdb/textdbV1.js';

// Import Day.js (external ES6 module) for date formatting
import dayjs from 'https://cdn.jsdelivr.net/npm/dayjs@1.11.10/+esm';
import relativeTime from 'https://cdn.jsdelivr.net/npm/dayjs@1.11.10/plugin/relativeTime/+esm';

// Import SortableJS (external ES6 module) for drag/drop reordering
import Sortable from 'https://cdn.jsdelivr.net/npm/sortablejs@1.15.0/+esm';

// Import Tippy.js (external ES6 module) for tooltips
import tippy from 'https://cdn.jsdelivr.net/npm/tippy.js@6/+esm';

// Configure Day.js with relative time plugin
dayjs.extend(relativeTime);

/**
 * ===================================
 * SECTION 1: GLOBAL STATE & CONFIGURATION
 * ===================================
 */

// Our local copy of the to-dos array
// We keep this in sync with TextDB
let todos = [];

/**
 * ===================================
 * SECTION 2: DOM ELEMENT REFERENCES
 * ===================================
 *
 * We grab references to HTML elements ONCE at the start.
 * This is more efficient than searching for elements every time.
 *
 * document.getElementById() finds an element by its id attribute
 * document.querySelector() finds the FIRST element matching a CSS selector
 */
const todoForm = document.getElementById('todo-form');
const todoTitleInput = document.getElementById('todo-title');
const todoDescriptionInput = document.getElementById('todo-description');
const todoDateInput = document.getElementById('todo-date');
const todoPriorityInput = document.getElementById('todo-priority');
const todoListContainer = document.getElementById('todo-list');
const emptyStateElement = document.getElementById('empty-state');
const editModal = document.getElementById('edit-modal');
const editForm = document.getElementById('edit-form');
const editIdInput = document.getElementById('edit-id');
const editTitleInput = document.getElementById('edit-title');
const editDescriptionInput = document.getElementById('edit-description');
const editDateInput = document.getElementById('edit-date');
const editPriorityInput = document.getElementById('edit-priority');
const closeModalBtn = document.getElementById('close-modal');
const cancelEditBtn = document.getElementById('cancel-edit');

// View elements
const addView = document.getElementById('add-view');
const listView = document.getElementById('list-view');
const navAdd = document.getElementById('nav-add');
const navList = document.getElementById('nav-list');
const taskCount = document.getElementById('task-count');


/**
 * ===================================
 * SECTION 3: TEXTDB HELPER FUNCTIONS
 * ===================================
 *
 * Helper functions that wrap the TextDB library for this app's specific needs.
 */

/**
 * Save todos to TextDB
 * Wraps todos in our app's data structure before saving
 */
async function saveTodosToTextDB(todosArray) {
    const dataToSave = {
        todos: todosArray,
        lastUpdated: new Date().toISOString()
    };

    const success = await save(dataToSave);

    if (!success) {
        showToast('Failed to save changes. Please try again.', 'error');
    }

    return success;
}


/**
 * ===================================
 * SECTION 5: TO-DO CRUD OPERATIONS
 * ===================================
 *
 * CRUD = Create, Read, Update, Delete
 * These are the four basic operations for managing data.
 */

/**
 * CREATE: Add a new to-do
 *
 * @param {string} title - The task title
 * @param {string} description - Task description (optional)
 * @param {string} dueDate - The due date (YYYY-MM-DD format)
 * @param {string} priority - Priority level (low/medium/high)
 */
async function addTodo(title, description, dueDate, priority) {
    // Create a new todo object
    const newTodo = {
        id: generateId(),                // Unique ID for this specific todo
        title: title,
        description: description || '',  // Empty string if no description
        dueDate: dueDate || null,        // null if no date provided
        priority: priority || 'medium',
        completed: false,                // New todos start uncompleted
        createdAt: new Date().toISOString()
    };

    // Add to our local array
    todos.push(newTodo);

    // Save to TextDB
    const saved = await saveTodosToTextDB(todos);

    if (saved) {
        // Update the UI
        renderTodos();
        showToast('Task added successfully!', 'success');
    }
}

/**
 * READ: Display todos in the UI
 *
 * This function clears the current list and rebuilds it from our todos array.
 * This is a simple approach - for very large lists, you might optimize this.
 */
function renderTodos() {
    // Clear the current content
    todoListContainer.innerHTML = '';

    // Update task count in navigation
    taskCount.textContent = todos.length;

    // Show/hide empty state
    if (todos.length === 0) {
        emptyStateElement.style.display = 'block';
        return;
    } else {
        emptyStateElement.style.display = 'none';
    }

    // Sort todos: uncompleted first, then by priority, then by due date
    const sortedTodos = [...todos].sort((a, b) => {
        // Completed items go to the bottom
        if (a.completed !== b.completed) {
            return a.completed ? 1 : -1;
        }

        // Priority order: high > medium > low
        const priorityOrder = { high: 0, medium: 1, low: 2 };
        if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
            return priorityOrder[a.priority] - priorityOrder[b.priority];
        }

        // Sort by due date (earlier dates first, null dates last)
        if (a.dueDate && b.dueDate) {
            return new Date(a.dueDate) - new Date(b.dueDate);
        }
        return a.dueDate ? -1 : 1;
    });

    // Create HTML for each todo
    sortedTodos.forEach(todo => {
        const todoElement = createTodoElement(todo);
        todoListContainer.appendChild(todoElement);
    });

    // Initialize Lucide icons for the newly added elements
    lucide.createIcons();
}

/**
 * Create HTML element for a single todo
 *
 * @param {Object} todo - The todo object
 * @returns {HTMLElement} - The todo element
 */
function createTodoElement(todo) {
    // Create the container div
    const div = document.createElement('div');
    div.className = `todo-item ${todo.completed ? 'completed' : ''}`;
    div.dataset.id = todo.id;  // Store ID for easy lookup

    // Format the due date for display using Day.js (external ES6 module)
    let dateDisplay = '';
    let dateClass = '';
    if (todo.dueDate) {
        const dueDay = dayjs(todo.dueDate);
        const today = dayjs().startOf('day');
        const diffDays = dueDay.diff(today, 'day');

        // Use relative time for dates within a week, otherwise show formatted date
        if (diffDays === 0) {
            dateDisplay = 'Today';
            dateClass = 'date-today';
        } else if (diffDays === 1) {
            dateDisplay = 'Tomorrow';
            dateClass = 'date-tomorrow';
        } else if (diffDays === -1) {
            dateDisplay = 'Yesterday';
            dateClass = 'date-overdue';
        } else if (diffDays < -1) {
            dateDisplay = dueDay.fromNow(); // e.g., "2 days ago"
            dateClass = 'date-overdue';
        } else if (diffDays <= 7) {
            dateDisplay = dueDay.format('dddd'); // e.g., "Friday"
            dateClass = 'date-this-week';
        } else {
            dateDisplay = dueDay.format('MMM D'); // e.g., "Jan 15"
            dateClass = 'date-future';
        }
    }

    // Build the HTML
    div.innerHTML = `
        <div class="todo-checkbox">
            <input
                type="checkbox"
                ${todo.completed ? 'checked' : ''}
                onchange="toggleTodo('${todo.id}')"
            >
        </div>
        <div class="todo-content">
            <span class="todo-title">${escapeHtml(todo.title)}</span>
            ${todo.description ? `<span class="todo-description">${escapeHtml(todo.description)}</span>` : ''}
            <div class="todo-meta">
                ${dateDisplay ? `
                    <span class="todo-date ${dateClass}">
                        <i data-lucide="calendar"></i>
                        ${dateDisplay}
                    </span>
                ` : ''}
                <span class="priority-badge ${todo.priority}">
                    ${todo.priority}
                </span>
            </div>
        </div>
        <div class="todo-actions">
            <button class="btn-icon btn-edit" onclick="openEditModal('${todo.id}')" title="Edit">
                <i data-lucide="pencil"></i>
            </button>
            <button class="btn-icon btn-delete" onclick="deleteTodo('${todo.id}')" title="Delete">
                <i data-lucide="trash-2"></i>
            </button>
        </div>
    `;

    // Note: Icons will be initialized after element is added to DOM
    // (in the renderTodos function)
    return div;
}

/**
 * UPDATE: Toggle todo completion status
 *
 * @param {string} id - The ID of the todo to toggle
 */
async function toggleTodo(id) {
    // Find the todo in our array
    const todo = todos.find(t => t.id === id);

    if (todo) {
        // Toggle the completed status
        todo.completed = !todo.completed;

        // Save to TextDB
        const saved = await saveTodosToTextDB(todos);

        if (saved) {
            // Update the UI
            renderTodos();
        }
    }
}

/**
 * UPDATE: Open the edit modal with todo data
 *
 * @param {string} id - The ID of the todo to edit
 */
function openEditModal(id) {
    const todo = todos.find(t => t.id === id);

    if (todo) {
        // Fill the form with current data
        editIdInput.value = todo.id;
        editTitleInput.value = todo.title;
        editDescriptionInput.value = todo.description || '';
        editDateInput.value = todo.dueDate || '';
        editPriorityInput.value = todo.priority;

        // Show the modal
        editModal.classList.add('show');
    }
}

/**
 * Close the edit modal
 */
function closeEditModal() {
    editModal.classList.remove('show');
    editForm.reset();
}

/**
 * UPDATE: Save edited todo
 *
 * @param {string} id - The ID of the todo being edited
 * @param {string} title - New title
 * @param {string} description - New description
 * @param {string} dueDate - New due date
 * @param {string} priority - New priority
 */
async function updateTodo(id, title, description, dueDate, priority) {
    const todo = todos.find(t => t.id === id);

    if (todo) {
        // Update the todo object
        todo.title = title;
        todo.description = description || '';
        todo.dueDate = dueDate || null;
        todo.priority = priority;

        // Save to TextDB
        const saved = await saveTodosToTextDB(todos);

        if (saved) {
            // Update UI
            renderTodos();
            closeEditModal();
            showToast('Task updated successfully!', 'success');
        }
    }
}

/**
 * DELETE: Remove a todo
 *
 * @param {string} id - The ID of the todo to delete
 */
async function deleteTodo(id) {
    // Confirm before deleting
    if (!confirm('Are you sure you want to delete this task?')) {
        return;
    }

    // Filter out the deleted todo
    // This creates a new array without the todo with matching ID
    todos = todos.filter(t => t.id !== id);

    // Save to TextDB
    const saved = await saveTodosToTextDB(todos);

    if (saved) {
        // Update UI
        renderTodos();
        showToast('Task deleted!', 'success');
    }
}


/**
 * ===================================
 * SECTION 6: THEME MANAGEMENT
 * ===================================
 *
 * Light/Dark mode toggle using CSS variables.
 * We store the preference in localStorage so it persists between visits.
 */

/**
 * Initialize theme from saved preference or system preference
 */
function initTheme() {
    let theme;

    // Check localStorage for saved preference
    const savedTheme = localStorage.getItem('theme');

    if (savedTheme) {
        theme = savedTheme;
    } else {
        // No saved preference - check system preference
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        theme = prefersDark ? 'dark' : 'light';
    }

    // Apply theme
    applyTheme(theme);
}

/**
 * Apply theme to the page
 *
 * @param {string} theme - 'light', 'dark', 'ocean', or 'sunset'
 */
function applyTheme(theme) {
    // Remove all theme classes
    document.body.classList.remove('dark-mode', 'ocean-mode', 'sunset-mode');

    // Add the appropriate theme class (light is default, no class needed)
    if (theme === 'dark') {
        document.body.classList.add('dark-mode');
    } else if (theme === 'ocean') {
        document.body.classList.add('ocean-mode');
    } else if (theme === 'sunset') {
        document.body.classList.add('sunset-mode');
    }

    // Set active state on theme options
    document.querySelectorAll('.settings-option').forEach(btn => {
        const btnTheme = btn.textContent.trim().toLowerCase();
        btn.classList.toggle('active', btnTheme === theme);
    });
}

/**
 * Set theme directly
 *
 * @param {string} theme - 'light', 'dark', 'ocean', or 'sunset'
 */
function setTheme(theme) {
    // Save to localStorage
    localStorage.setItem('theme', theme);

    // Apply the theme
    applyTheme(theme);

    // Close all settings menus
    document.querySelectorAll('.settings-menu').forEach(menu => {
        menu.classList.remove('show');
    });

    // Re-initialize icons
    lucide.createIcons();
}

/**
 * Toggle settings menu visibility
 *
 * @param {string} location - 'welcome' or 'app'
 */
function toggleSettingsMenu(location) {
    const menu = document.getElementById(`settings-menu-${location}`);
    const isOpen = menu.classList.contains('show');

    // Close all menus first
    document.querySelectorAll('.settings-menu').forEach(m => {
        m.classList.remove('show');
    });

    // Toggle this menu
    if (!isOpen) {
        menu.classList.add('show');
    }
}

// Make functions available globally for onclick handlers
window.setTheme = setTheme;
window.toggleSettingsMenu = toggleSettingsMenu;

/**
 * Switch between Add Task and Task List views
 *
 * @param {string} view - 'add' or 'list'
 */
function showView(view) {
    if (view === 'add') {
        addView.style.display = 'block';
        listView.style.display = 'none';
        navAdd.classList.add('active');
        navList.classList.remove('active');
    } else {
        addView.style.display = 'none';
        listView.style.display = 'block';
        navAdd.classList.remove('active');
        navList.classList.add('active');
    }

    // Re-initialize icons for the new view
    lucide.createIcons();
}

// Make functions available globally for onclick handlers
window.showView = showView;
window.toggleTodo = toggleTodo;
window.openEditModal = openEditModal;
window.deleteTodo = deleteTodo;


/**
 * ===================================
 * SECTION 7: UTILITY FUNCTIONS
 * ===================================
 */

/**
 * Escape HTML to prevent XSS attacks
 *
 * XSS (Cross-Site Scripting) is when malicious code is injected into a page.
 * By escaping HTML characters, we prevent this.
 *
 * @param {string} text - Text to escape
 * @returns {string} - Escaped text
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * Show a toast notification
 *
 * @param {string} message - Message to display
 * @param {string} type - Type of toast (success/error)
 */
function showToast(message, type = 'success') {
    // Create toast element
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;

    // Add to page
    document.body.appendChild(toast);

    // Remove after 3 seconds
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

/**
 * ===================================
 * SECTION 8: EVENT LISTENERS
 * ===================================
 *
 * Event listeners wait for user actions (clicks, form submissions, etc.)
 * and run code when those actions happen.
 */

// Add todo form submission
todoForm.addEventListener('submit', async (e) => {
    // Prevent the form from submitting normally (which would reload the page)
    e.preventDefault();

    // Get values from form inputs
    const title = todoTitleInput.value.trim();
    const description = todoDescriptionInput.value.trim();
    const dueDate = todoDateInput.value;
    const priority = todoPriorityInput.value;

    // Validate - title is required
    if (!title) {
        showToast('Please enter a task title', 'error');
        return;
    }

    // Add the todo
    await addTodo(title, description, dueDate, priority);

    // Reset the form
    todoForm.reset();

    // Switch to list view to show the added task
    showView('list');
});

// Edit form submission
editForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const id = editIdInput.value;
    const title = editTitleInput.value.trim();
    const description = editDescriptionInput.value.trim();
    const dueDate = editDateInput.value;
    const priority = editPriorityInput.value;

    if (!title) {
        showToast('Please enter a task title', 'error');
        return;
    }

    await updateTodo(id, title, description, dueDate, priority);
});

// Close settings menu when clicking outside
document.addEventListener('click', (e) => {
    if (!e.target.closest('.settings-wrapper')) {
        document.querySelectorAll('.settings-menu').forEach(menu => {
            menu.classList.remove('show');
        });
    }
});

// Close modal buttons
closeModalBtn.addEventListener('click', closeEditModal);
cancelEditBtn.addEventListener('click', closeEditModal);

// Close modal when clicking outside
editModal.addEventListener('click', (e) => {
    if (e.target === editModal) {
        closeEditModal();
    }
});

// Close modal with Escape key
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && editModal.classList.contains('show')) {
        closeEditModal();
    }
});


/**
 * ===================================
 * SECTION 9: INITIALIZATION
 * ===================================
 *
 * This code runs when the page loads.
 * It sets everything up and gets the app ready to use.
 */

// Main initialization function
async function init() {
    console.log('Initializing To-Do App...');

    // 1. Initialize the theme
    initTheme();

    // 2. Initialize Lucide icons
    lucide.createIcons();

    // 3. Initialize TextDB and load data
    const { id, data } = await setup();
    console.log('TextDB initialized with ID:', id);

    // 4. Load todos from data (or empty array if new)
    todos = data?.todos || [];
    renderTodos();

    // 5. Initialize SortableJS (external ES6 module) for drag/drop reordering
    initSortable();

    // 6. Initialize Tippy.js (external ES6 module) for tooltips
    initTooltips();

    console.log('App initialized. Todos:', todos.length);
}

/**
 * Initialize SortableJS for drag/drop task reordering
 * Uses external ES6 module: sortablejs
 */
function initSortable() {
    const todoListContainer = document.getElementById('todo-list');

    if (todoListContainer) {
        new Sortable(todoListContainer, {
            animation: 150, // Animation duration in ms
            ghostClass: 'sortable-ghost', // Class for the placeholder (hidden)
            chosenClass: 'sortable-chosen', // Class for the chosen item
            dragClass: 'sortable-drag', // Class for the dragging item
            handle: '.todo-content', // Only drag by the content area
            filter: '.btn-icon', // Don't drag when clicking buttons
            forceFallback: true, // Use custom drag element (better mobile support)
            fallbackTolerance: 3, // Ignore small movements
            delay: 150, // Small delay for mobile (long-press to start drag)
            delayOnTouchOnly: true, // Only apply delay on touch devices

            onEnd: async function(evt) {
                // Only process if the position actually changed
                if (evt.oldIndex !== evt.newIndex) {
                    // Reorder the todos array to match the new DOM order
                    const movedTodo = todos.splice(evt.oldIndex, 1)[0];
                    todos.splice(evt.newIndex, 0, movedTodo);

                    // Save the new order to TextDB
                    await saveTodosToTextDB(todos);

                    showToast('Task order updated', 'success');
                }
            }
        });
    }
}

/**
 * Initialize Tippy.js for tooltips
 * Uses external ES6 module: tippy.js
 */
function initTooltips() {
    // Default options for all tooltips
    const defaultOptions = {
        theme: 'light-border',
        animation: 'shift-away',
        arrow: true,
        delay: [100, 0], // Small delay on show, none on hide
        touch: ['hold', 500], // On mobile: tap and hold to show (500ms)
    };

    // Initialize all tooltips with data-tippy-content attribute
    tippy('[data-tippy-content]', defaultOptions);

    // Settings button tooltip
    tippy('#settings-btn-app', {
        content: 'Change theme',
        placement: 'bottom',
        ...defaultOptions
    });

    // Navigation tabs
    tippy('#nav-add', {
        content: 'Create a new task',
        placement: 'bottom',
        ...defaultOptions
    });

    tippy('#nav-list', {
        content: 'View all tasks',
        placement: 'bottom',
        ...defaultOptions
    });

    // Info icons with detailed tooltips (these use data-tippy-content in HTML)
    // Initialize any dynamically added info icons
    tippy('.info-icon', defaultOptions);
}

// Run initialization when DOM is ready
document.addEventListener('DOMContentLoaded', init);
