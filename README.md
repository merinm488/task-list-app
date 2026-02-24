# To-Do App

A simple, shareable to-do application built with vanilla JavaScript that uses **TextDB** as a lightweight backend for data persistence.

## Features

- **Create tasks** with title, description, due date, and priority
- **Edit and delete** existing tasks
- **Mark tasks as complete** with checkboxes
- **4 beautiful themes**: Light, Dark, Ocean, and Sunset
- **Shareable lists** via URL - anyone with the link can view and edit
- **Responsive design** - works on desktop and mobile
- **No backend required** - uses TextDB for cloud storage

## Live Demo

Visit the app: [https://merinm488.github.io/todo-app/](https://merinm488.github.io/todo-app/)

## How It Works

### URL-Based Sharing

The app uses URL query strings to identify different task lists:

```
https://merinm488.github.io/todo-app/?id=my-tasks
https://merinm488.github.io/todo-app/?id=work-projects
https://merinm488.github.io/todo-app/?id=shopping-list
```

- Each unique `id` creates a separate task list
- Share the URL with anyone to collaborate on the same list
- No login or account required

### TextDB Backend

This app uses [TextDB](https://textdb.dev) as a simple, serverless database:

- **No backend server** to deploy or maintain
- **No database** to configure
- Data is stored in the cloud under a unique key
- Read and write operations via simple HTTP requests

#### How TextDB is Used

```javascript
// Read data
const response = await fetch('https://textdb.dev/api/data/your-list-id');
const data = await response.json();

// Write data
await fetch('https://textdb.dev/api/data/your-list-id', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ todos: [...] })
});
```

## Tech Stack

- **HTML5** - Structure
- **CSS3** - Styling with CSS variables for theming
- **JavaScript (ES6+)** - Application logic with ES modules
- **TextDB** - Cloud data storage
- **Lucide Icons** - Beautiful SVG icons

## Project Structure

```
todo-app/
├── index.html      # Main HTML structure
├── styles.css      # All styling including 4 themes
├── app.js          # Application logic
├── lib/
│   └── textdb.js   # Reusable TextDB library
└── README.md       # This file
```

## Running Locally

1. Clone the repository:
   ```bash
   git clone https://github.com/merinm488/todo-app.git
   cd todo-app
   ```

2. Start a local server:
   ```bash
   python3 -m http.server 8000
   ```

3. Open in browser: `http://localhost:8000`

## TextDB Library

This app uses a custom TextDB library (`lib/textdb.js`) for data persistence. The library provides a simple API for:

- `setup()` - Initialize and load data
- `save(data)` - Save data to TextDB
- `load()` - Load data from TextDB
- `generateId()` - Generate random IDs
- `slugify(name)` - Convert names to URL-safe slugs

## Themes

| Theme | Description |
|-------|-------------|
| Light | Clean white with violet accents |
| Dark | Deep navy with teal accents |
| Ocean | Calming blue tones |
| Sunset | Warm peach/coral tones |

## Important Notes

- **TextDB is public** - Anyone with the list ID can read and write data
- **Not for sensitive data** - Don't store passwords or personal information
- **Great for** - Personal task lists, shared shopping lists, team to-dos, quick prototypes

## License

MIT License - Feel free to use and modify for your own projects.

---

Built with vanilla JavaScript and [TextDB](https://textdb.dev)
