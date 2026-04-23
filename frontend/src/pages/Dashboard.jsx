import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { fetchTodos, createTodo, updateTodo, deleteTodo } from "../api/api";
import TodoInput from "../components/TodoInput";
import TodoItem from "../components/TodoItem";
import FilterTabs from "../components/FilterTabs";
import StatsBar from "../components/StatsBar";
import ThemeToggle from "../components/ThemeToggle";

export default function Dashboard() {
  const { user, logoutUser } = useAuth();
  const [todos, setTodos] = useState([]);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sortBy, setSortBy] = useState("priority");

  const loadTodos = async () => {
    try {
      const data = await fetchTodos();
      setTodos(data);
    } catch (err) {
      setError("Failed to load tasks. Is the backend running?");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTodos();
  }, []);

  // Add todo
  const handleAdd = async (title, priority, tags) => {
    const newTodo = await createTodo(title, priority, tags);
    setTodos((prev) => [newTodo, ...prev]);
  };

  // Toggle
  const handleToggle = async (todo) => {
    const tagNames = todo.tags.map(t => typeof t === 'string' ? t : t.name);
    const updated = await updateTodo(todo.id, todo.title, !todo.completed, todo.priority, tagNames);
    setTodos((prev) => prev.map((t) => (t.id === todo.id ? { ...t, ...updated } : t)));
  };

  // Edit
  const handleEdit = async (id, title, completed, priority, tags) => {
    const updated = await updateTodo(id, title, completed, priority, tags);
    setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, ...updated } : t)));
  };

  // Delete
  const handleDelete = async (id) => {
    await deleteTodo(id);
    setTodos((prev) => prev.filter((t) => t.id !== id));
  };

  // Clear all completed
  const handleClearCompleted = async () => {
    const completed = todos.filter((t) => t.completed);
    await Promise.all(completed.map((t) => deleteTodo(t.id)));
    setTodos((prev) => prev.filter((t) => !t.completed));
  };

  // Filtering + search + sorting
  const sortedTodos = [...todos].sort((a, b) => {
    if (sortBy === "alpha") {
      return a.title.localeCompare(b.title);
    }
    if (sortBy === "priority") {
      const pMap = { High: 3, Medium: 2, Low: 1 };
      return (pMap[b.priority] || 0) - (pMap[a.priority] || 0);
    }
    if (sortBy === "priority-low") {
      const pMap = { High: 3, Medium: 2, Low: 1 };
      return (pMap[a.priority] || 0) - (pMap[b.priority] || 0);
    }
    return 0;
  });

  const filteredTodos = sortedTodos.filter((t) => {
    const matchesFilter =
      filter === "all" ||
      (filter === "active" && !t.completed) ||
      (filter === "completed" && t.completed);
    
    const searchTerm = search.toLowerCase();
    const matchesSearch = t.title.toLowerCase().includes(searchTerm) || 
                         (t.tags && t.tags.some(tag => (typeof tag === 'string' ? tag : tag.name).toLowerCase().includes(searchTerm)));
    
    return matchesFilter && matchesSearch;
  });

  const counts = {
    all: todos.length,
    active: todos.filter((t) => !t.completed).length,
    completed: todos.filter((t) => t.completed).length,
  };

  const completedCount = todos.filter((t) => t.completed).length;

  return (
    <div className="dashboard">
      {/* Header */}
      <header className="dashboard-header">
        <div className="header-left">
          <div className="header-logo">
            <span className="logo-icon">✓</span>
            <span className="logo-text">TaskFlow</span>
          </div>
        </div>
        <div className="header-right">
          {user && (
            <span className="user-badge">
              <span className="user-avatar">
                {user.email.charAt(0).toUpperCase()}
              </span>
              <span className="user-email">{user.email}</span>
            </span>
          )}
          <ThemeToggle />
          <button
            id="logout-btn"
            className="btn-logout"
            onClick={logoutUser}
            title="Sign out"
          >
            Sign Out
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="dashboard-main">
        <div className="dashboard-container">
          {/* Page Title */}
          <div className="page-title-area">
            <h1 className="page-title">My Tasks</h1>
            <p className="page-subtitle">
              {counts.active === 0 && counts.all > 0
                ? "🎉 All tasks completed!"
                : counts.active > 0
                ? `${counts.active} task${counts.active !== 1 ? "s" : ""} remaining`
                : "Start by adding a task below"}
            </p>
          </div>

          {/* Stats */}
          {todos.length > 0 && <StatsBar todos={todos} />}

          {/* Add Todo */}
          <TodoInput onAdd={handleAdd} />

          {/* Toolbar */}
          <div className="toolbar">
            <FilterTabs active={filter} onChange={setFilter} counts={counts} />
            <div className="toolbar-right">
              <div className="search-wrapper">
                <span className="search-icon">🔍</span>
                <input
                  id="search-input"
                  type="text"
                  className="search-input"
                  placeholder="Search tasks..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                {search && (
                  <button
                    className="search-clear"
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                  >
                    ×
                  </button>
                )}
              </div>
              <select
                id="sort-select"
                className="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="alpha">Alphabetical</option>
                <option value="priority">Priority (High to Low)</option>
                <option value="priority-low">Priority (Low to High)</option>
              </select>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="dashboard-error">
              <span>⚠</span> {error}
              <button onClick={loadTodos} className="retry-btn">Retry</button>
            </div>
          )}

          {/* Todo List */}
          <div className="todo-list">
            {loading ? (
              <div className="list-loading">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="skeleton-item" />
                ))}
              </div>
            ) : filteredTodos.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">
                  {search
                    ? "🔍"
                    : filter === "completed"
                    ? "🏆"
                    : filter === "active"
                    ? "✨"
                    : "📝"}
                </div>
                <p className="empty-title">
                  {search
                    ? "No tasks match your search"
                    : filter === "completed"
                    ? "No completed tasks yet"
                    : filter === "active"
                    ? "No active tasks"
                    : "No tasks yet"}
                </p>
                <p className="empty-subtitle">
                  {search
                    ? "Try a different search term"
                    : "Add a task above to get started"}
                </p>
              </div>
            ) : (
              filteredTodos.map((todo) => (
                <TodoItem
                  key={todo.id}
                  todo={todo}
                  onToggle={handleToggle}
                  onDelete={handleDelete}
                  onEdit={handleEdit}
                />
              ))
            )}
          </div>

          {/* Footer actions */}
          {completedCount > 0 && (
            <div className="list-footer">
              <span className="footer-hint">
                {completedCount} task{completedCount !== 1 ? "s" : ""} completed
              </span>
              <button
                id="clear-completed-btn"
                className="btn-clear"
                onClick={handleClearCompleted}
              >
                Clear Completed
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
