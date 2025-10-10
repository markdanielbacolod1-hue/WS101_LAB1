// Updated JavaScript for handling CRUD operations using Fetch API
// Assumes backend runs on http://localhost:8080/todos
// Enhanced to handle common todo fields: id, username, description, targetDate, done
// Logs to console for debugging; fetches existing todos on load

const API_BASE = 'http://localhost:8080'; // Change port/path if needed (e.g., '/api')
const todoForm = document.getElementById('todoForm');
const todoInput = document.getElementById('todoInput');
const todoDate = document.getElementById('todoDate');
const todoDone = document.getElementById('todoDone');
const editId = document.getElementById('editId');
const editUsername = document.getElementById('editUsername');
const submitBtn = document.getElementById('submitBtn');
const cancelBtn = document.getElementById('cancelBtn');
const refreshBtn = document.getElementById('refreshBtn');
const todoList = document.getElementById('todoList');
const errorMsg = document.getElementById('errorMsg');

let isEditing = false; // Flag to track if we're in edit mode

// Function to show error message
function showError(message) {
    console.error('Error:', message); // Log for debugging
    errorMsg.textContent = message;
    errorMsg.classList.remove('hidden');
    setTimeout(() => errorMsg.classList.add('hidden'), 5000);
}

// Function to get today's date in YYYY-MM-DD format
function getTodayDate() {
    return new Date().toISOString().split('T')[0];
}

// Function to fetch and display todos (Read operation) - Enhanced for existing data
async function fetchTodos() {
    console.log('Fetching todos from:', `${API_BASE}/todos`); // Debug log
    try {
        todoList.innerHTML = '<li class="loading">Loading todos from backend...</li>';
        
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout

        const response = await fetch(`${API_BASE}/todos`, { signal: controller.signal });
        clearTimeout(timeoutId);

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const todos = await response.json();
        console.log('Received todos:', todos); // Debug: Log the actual data

        displayTodos(todos);
        if (todos.length === 0) {
            console.log('No todos found in backend.');
        }
    } catch (error) {
        console.error('Fetch error:', error);
        if (error.name === 'AbortError') {
            showError('Request timed out. Backend may be slow or unresponsive.');
        } else {
            todoList.innerHTML = '<li class="error">Failed to load todos. Check console for details. Is backend running on ' + API_BASE + '?</li>';
            showError('Failed to load todos: ' + error.message);
        }
    }
}

// Function to display todos in the UI - Enhanced to show more fields
function displayTodos(todos) {
    console.log('Displaying todos:', todos); // Debug log
    todoList.innerHTML = '';
    if (todos.length === 0) {
        todoList.innerHTML = '<li>No todos found in backend.</li>';
        return;
    }
    todos.forEach(todo => {
        const li = document.createElement('li');
        const doneClass = todo.done ? 'completed' : '';
        const targetDate = todo.targetDate || 'No date';
        const username = todo.username || 'Unknown';
        
        li.innerHTML = `
            <div class="todo-details">
                <span class="todo-text" data-id="${todo.id}">${todo.description}</span>
                <div class="todo-date">Date: ${targetDate} | User: ${username}</div>
                <div class="todo-done ${doneClass}">Status: ${todo.done ? 'Done' : 'Pending'}</div>
            </div>
            <div>
                <button class="edit-btn" onclick="editTodo(${todo.id}, '${todo.description.replace(/'/g, "\\'")}', '${todo.targetDate || ''}', ${todo.done || false})">Edit</button>
                <button class="delete-btn" onclick="deleteTodo(${todo.id})">Delete</button>
            </div>
        `;
        todoList.appendChild(li);
    });
}

// Function to handle form submission (Create or Update) - Added required fields
async function handleSubmit(e) {
    e.preventDefault();
    const description = todoInput.value.trim();
    if (!description) {
        showError('Description is required.');
        return;
    }

    const todoData = {
        id: isEditing ? parseInt(editId.value) : null,
        username: editUsername.value || 'in28minutes', // Default username
        description,
        targetDate: todoDate.value || getTodayDate(), // Date (default today)
        done: todoDone.checked || false // Done status
    };

    console.log('Submitting todo:', todoData); // Debug log

    try {
        let response;
        if (isEditing) {
            // Update operation
            response = await fetch(`${API_BASE}/todos/${todoData.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(todoData)
            });
        } else {
            // Create operation (omit id for POST)
            const createData = { ...todoData, id: undefined };
            response = await fetch(`${API_BASE}/todos`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(createData)
            });
        }

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`HTTP ${response.status}: ${errorText}`);
        }

        console.log('Todo saved successfully.'); // Debug log
        resetForm();
        fetchTodos(); // Refresh to show updated list
    } catch (error) {
        console.error('Save error:', error);
        showError(`Failed to save todo: ${error.message}`);
    }
}

// Function to reset form to create mode
function resetForm() {
    isEditing = false;
    todoInput.value = '';
    todoDate.value = '';
    todoDone.checked = false;
    editId.value = '';
    editUsername.value = 'in28minutes';
    submitBtn.textContent = 'Add Todo';
    cancelBtn.classList.add('hidden');
    todoDate.classList.add('hidden');
    todoDone.parentElement.classList.add('hidden');
    todoForm.reset();
}

// Function to enter edit mode for a todo - Populates all fields
function editTodo(id, description, targetDate, done) {
    isEditing = true;
    todoInput.value = description;
    todoDate.value = targetDate || getTodayDate();
    todoDone.checked = done;
    editId.value = id;
    submitBtn.textContent = 'Update Todo';
    cancelBtn.classList.remove('hidden');
    todoDate.classList.remove('hidden');
    todoDone.parentElement.classList.remove('hidden');
    todoInput.focus();
    console.log('Entered edit mode for ID:', id); // Debug log
}

// Function to cancel edit
function cancelEdit() {
    resetForm();
}

// Function to delete a todo
async function deleteTodo(id) {
    if (!confirm('Are you sure you want to delete this todo?')) return;

    console.log('Deleting todo ID:', id); // Debug log

    try {
        const response = await fetch(`${API_BASE}/todos/${id}`, {
            method: 'DELETE'
        });
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        console.log('Todo deleted successfully.'); // Debug log
        fetchTodos(); // Refresh list to show remaining todos
    } catch (error) {
        console.error('Delete error:', error);
        showError('Failed to delete todo: ' + error.message);
    }
}

// Event listeners
todoForm.addEventListener('submit', handleSubmit);
cancelBtn.addEventListener('click', cancelEdit);
refreshBtn.addEventListener('click', fetchTodos); // Manual refresh

// Initial load - Fetch existing todos
console.log('Initializing app...'); // Debug log
fetchTodos();