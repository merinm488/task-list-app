/**
 * ===================================
 * TO-DO APP WITH TEXTDB BACKEND
 * ===================================
 *
 * This file contains ALL the JavaScript logic for our to-do application.
 * It handles:
 * 1. Reading the ID from URL query string
 * 2. Loading/saving data to TextDB
 * 3. CRUD operations (Create, Read, Update, Delete)
 * 4. Theme toggling (light/dark mode)
 * 5. User interface updates
 *
 * Read through the comments to understand each part!
 */

/**
 * ===================================
 * SECTION 1: GLOBAL STATE & CONFIGURATION
 * ===================================
 *
 * Global variables that the entire app needs access to.
 * These are defined at the top so they're available everywhere.
 */

// The TextDB API base URL - all our data goes through here
const TEXTDB_API = 'https://textdb.dev/api/data';

// The unique ID for this to-do list (from URL or generated)
// This is THE KEY that makes sharing work!
let listId = null;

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
const shareUrlElement = document.getElementById('share-url');
const copyUrlBtn = document.getElementById('copy-url-btn');
const editModal = document.getElementById('edit-modal');
const editForm = document.getElementById('edit-form');
const editIdInput = document.getElementById('edit-id');
const editTitleInput = document.getElementById('edit-title');
const editDescriptionInput = document.getElementById('edit-description');
const editDateInput = document.getElementById('edit-date');
const editPriorityInput = document.getElementById('edit-priority');
const closeModalBtn = document.getElementById('close-modal');
const cancelEditBtn = document.getElementById('cancel-edit');

// Welcome screen elements
const welcomeScreen = document.getElementById('welcome-screen');
const welcomeForm = document.getElementById('welcome-form');
const listNameInput = document.getElementById('list-name');
const appContainer = document.getElementById('app-container');
const joinLinkInput = document.getElementById('join-link');
const joinBtn = document.getElementById('join-btn');

// View elements
const addView = document.getElementById('add-view');
const listView = document.getElementById('list-view');
const navAdd = document.getElementById('nav-add');
const navList = document.getElementById('nav-list');
const taskCount = document.getElementById('task-count');


/**
 * ===================================
 * SECTION 3: URL QUERY STRING HANDLING
 * ===================================
 *
 * THE CORE CONCEPT OF THIS PROJECT!
 *
 * What is a Query String?
 * - It's the part of the URL after the "?"
 * - Example: in "mysite.com?page=2&color=blue"
 *   The query string is "?page=2&color=blue"
 * - It contains key-value pairs separated by "&"
 *
 * Why use it here?
 * - The "id" in the URL becomes our database key
 * - Different URL = different to-do list
 * - Sharing the URL shares the data!
 *
 * URLSearchParams is a built-in browser tool to parse query strings
 */

/**
 * Check if there's a list ID in the URL
 * Returns the ID if found, null otherwise
 */
function getListIdFromUrl() {
    const urlParams = new URLSearchParams(window.location.search);
    const id = urlParams.get('id');

    if (id) {
        console.log('Found list ID in URL:', id);
        return id;
    }

    return null;  // No ID - show welcome screen
}

/**
 * Convert a user-friendly list name to a URL-safe ID
 *
 * Examples:
 * - "My Shopping List" → "my-shopping-list"
 * - "Work Tasks!" → "work-tasks"
 * - "Family Chores 2024" → "family-chores-2024"
 *
 * This makes the URL readable and easy to share!
 */
function listNameToId(name) {
    return name
        .toLowerCase()                    // Convert to lowercase
        .trim()                           // Remove leading/trailing spaces
        .replace(/[^a-z0-9\s-]/g, '')     // Remove special characters (keep letters, numbers, spaces, hyphens)
        .replace(/\s+/g, '-')             // Replace spaces with hyphens
        .replace(/-+/g, '-')              // Replace multiple hyphens with single hyphen
        .replace(/^-|-$/g, '');           // Remove leading/trailing hyphens
}

/**
 * Generate a short random ID (fallback for empty names)
 */
function generateUniqueId() {
    // Generate a short random string (8 characters)
    const array = new Uint8Array(4);
    crypto.getRandomValues(array);
    return Array.from(array, b => b.toString(16).padStart(2, '0')).join('');
}


/**
 * ===================================
 * SECTION 4: TEXTDB API INTEGRATION
 * ===================================
 *
 * This is how we talk to TextDB - our "database in the cloud".
 *
 * What is an API?
 * - API = Application Programming Interface
 * - It's a way for different programs to talk to each other
 * - TextDB's API accepts HTTP requests and returns data
 *
 * We use the fetch() function to make HTTP requests.
 * fetch() returns a Promise - we use async/await to handle it cleanly.
 *
 * ASYNC/AWAIT EXPLAINED:
 * - async: Marks a function as asynchronous (it can use await)
 * - await: Pauses the function until a Promise resolves
 * - This makes async code read like sync code!
 */

/**
 * Load todos from TextDB
 *
 * This function:
 * 1. Makes a GET request to TextDB
 * 2. Parses the JSON response
 * 3. Returns the todos array (or empty array if nothing exists)
 */
async function loadTodosFromTextDB() {
    try {
        // fetch() makes an HTTP request
        // We're asking TextDB for data under our listId
        const response = await fetch(`${TEXTDB_API}/${listId}`);

        // Check if the request was successful
        // HTTP status 200 = OK, 404 = Not Found
        if (response.status === 404) {
            // No data yet - this is a new list
            console.log('No existing data found - starting fresh');
            return [];
        }

        if (!response.ok) {
            // Some other error occurred
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        // Parse the JSON response into a JavaScript object
        const data = await response.json();
        console.log('Loaded data from TextDB:', data);

        // Return the todos array, or empty array if structure is unexpected
        return data.todos || [];

    } catch (error) {
        // If anything goes wrong, log it and return empty array
        console.error('Error loading from TextDB:', error);
        return [];
    }
}

/**
 * Save todos to TextDB
 *
 * This function:
 * 1. Wraps our todos in an object
 * 2. Converts to JSON
 * 3. Sends a POST request to TextDB
 *
 * @param {Array} todosArray - The array of todo objects to save
 */
async function saveTodosToTextDB(todosArray) {
    try {
        // Prepare the data structure
        // We wrap todos in an object in case we want to add more data later
        const dataToSave = {
            todos: todosArray,
            lastUpdated: new Date().toISOString()
        };

        // fetch() with options for a POST request
        const response = await fetch(`${TEXTDB_API}/${listId}`, {
            method: 'POST',  // POST means we're sending data
            headers: {
                // Headers tell the server what kind of data we're sending
                'Content-Type': 'application/json'
            },
            // body is the actual data we're sending
            // JSON.stringify() converts JavaScript object to JSON string
            body: JSON.stringify(dataToSave)
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        console.log('Successfully saved to TextDB');
        return true;

    } catch (error) {
        console.error('Error saving to TextDB:', error);
        showToast('Failed to save changes. Please try again.', 'error');
        return false;
    }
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
        id: generateUniqueId(),          // Unique ID for this specific todo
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

    // Format the due date for display
    let dateDisplay = '';
    if (todo.dueDate) {
        const date = new Date(todo.dueDate);
        dateDisplay = date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric'
        });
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
                    <span class="todo-date">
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

// Make showView available globally for onclick handlers
window.showView = showView;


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
 * Copy the share URL to clipboard
 */
async function copyShareUrl() {
    const url = window.location.href;

    try {
        // Modern clipboard API
        await navigator.clipboard.writeText(url);
        showToast('URL copied to clipboard!', 'success');
    } catch (err) {
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = url;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        showToast('URL copied to clipboard!', 'success');
    }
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

// Copy URL button
copyUrlBtn.addEventListener('click', copyShareUrl);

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

/**
 * Show the welcome screen (no list selected)
 */
function showWelcomeScreen() {
    welcomeScreen.style.display = 'flex';
    appContainer.style.display = 'none';
    document.body.classList.remove('has-list');

    // Focus on the input
    setTimeout(() => listNameInput.focus(), 100);
}

/**
 * Show the main app (list selected)
 */
function showApp() {
    welcomeScreen.style.display = 'none';
    appContainer.style.display = 'block';
    document.body.classList.add('has-list');
}

/**
 * Navigate to a list by ID
 * This updates the URL and loads the list
 */
function navigateToList(id) {
    // Update the URL
    const newUrl = `${window.location.origin}${window.location.pathname}?id=${encodeURIComponent(id)}`;
    window.history.pushState({}, '', newUrl);

    // Set the list ID
    listId = id;

    // Show the app
    showApp();

    // Update share URL display
    shareUrlElement.textContent = window.location.href;

    // Load todos
    loadTodosFromTextDB().then(loadedTodos => {
        todos = loadedTodos;
        renderTodos();
        console.log('List loaded:', listId, 'Todos:', todos.length);
    });
}

// Main initialization function
async function init() {
    console.log('Initializing To-Do App...');

    // 1. Initialize the theme
    initTheme();

    // 2. Initialize Lucide icons
    lucide.createIcons();

    // 3. Check if there's a list ID in the URL
    const existingId = getListIdFromUrl();

    if (existingId) {
        // List ID exists - show the app
        listId = existingId;
        showApp();
        shareUrlElement.textContent = window.location.href;

        // Load todos
        todos = await loadTodosFromTextDB();
        renderTodos();

        console.log('App initialized with existing list:', listId);
    } else {
        // No list ID - show welcome screen
        showWelcomeScreen();
        console.log('Showing welcome screen');
    }
}

// Welcome form submission - user enters a list name
welcomeForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const listName = listNameInput.value.trim();

    if (!listName) {
        showToast('Please enter a name for your list', 'error');
        return;
    }

    // Convert name to URL-safe ID
    let id = listNameToId(listName);

    // If the name resulted in empty ID, generate a random one
    if (!id) {
        id = generateUniqueId();
    }

    console.log('Creating/opening list:', id, '(from name:', listName + ')');

    // Navigate to the list
    navigateToList(id);

    showToast(`Opened "${listName}"`, 'success');
});

// Join button - user pastes a shared link
joinBtn.addEventListener('click', () => {
    const pastedLink = joinLinkInput.value.trim();

    if (!pastedLink) {
        showToast('Please paste a link', 'error');
        return;
    }

    // Extract the ID from the pasted URL
    // It could be a full URL like "https://site.com/?id=my-list" or just "?id=my-list"
    let id = null;

    try {
        // Try to parse as a full URL
        const url = new URL(pastedLink);
        id = url.searchParams.get('id');
    } catch (e) {
        // Not a full URL - try to extract from query string
        if (pastedLink.includes('id=')) {
            const match = pastedLink.match(/id=([^&]+)/);
            if (match) {
                id = decodeURIComponent(match[1]);
            }
        }
    }

    if (!id) {
        showToast('Could not find a list ID in that link', 'error');
        return;
    }

    console.log('Joining list from link:', id);

    // Navigate to the list
    navigateToList(id);
});

// Also allow pressing Enter in the join input
joinLinkInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        joinBtn.click();
    }
});

// Run initialization when DOM is ready
document.addEventListener('DOMContentLoaded', init);
