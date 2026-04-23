import { useState, useRef, useEffect } from "react";
import { createSubtask, toggleSubtask, updateSubtask, deleteSubtask } from "../api/api";

export default function TodoItem({ todo, onToggle, onDelete, onEdit }) {
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(todo.title);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const inputRef = useRef(null);
  
  // Subtask local state
  const [subtasks, setSubtasks] = useState(todo.subtasks || []);
  const [newSubtaskText, setNewSubtaskText] = useState("");
  const [addingSubtask, setAddingSubtask] = useState(false);
  const [editingSubtaskId, setEditingSubtaskId] = useState(null);
  const [subtaskEditText, setSubtaskEditText] = useState("");

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleSave = async () => {
    if (!editText.trim()) return;
    if (editText.trim() === todo.title) {
      setIsEditing(false);
      return;
    }
    setSaving(true);
    try {
      const tagNames = todo.tags.map(t => typeof t === 'string' ? t : t.name);
      await onEdit(todo.id, editText.trim(), todo.completed, todo.priority, tagNames);
      setIsEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") handleSave();
    if (e.key === "Escape") {
      setEditText(todo.title);
      setIsEditing(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(todo.id);
    } catch {
      setDeleting(false);
    }
  };

  // Subtask Handlers
  const handleAddSubtask = async (e) => {
    e.preventDefault();
    if (!newSubtaskText.trim() || addingSubtask) return;
    
    setAddingSubtask(true);
    try {
      const added = await createSubtask(todo.id, newSubtaskText.trim());
      setSubtasks([...subtasks, added]);
      setNewSubtaskText("");
    } catch (err) {
      console.error(err);
    } finally {
      setAddingSubtask(false);
    }
  };

  const handleToggleSubtask = async (id) => {
    try {
      const updated = await toggleSubtask(id);
      setSubtasks(subtasks.map(s => s.id === id ? updated : s));
    } catch (err) {
      console.error(err);
    }
  };

  const handleEditSubtask = (sub) => {
    setEditingSubtaskId(sub.id);
    setSubtaskEditText(sub.title);
  };

  const handleSaveSubtask = async (id, completed) => {
    if (!subtaskEditText.trim()) return;
    try {
      const updated = await updateSubtask(id, subtaskEditText.trim(), completed);
      setSubtasks(subtasks.map(s => s.id === id ? updated : s));
      setEditingSubtaskId(null);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteSubtask = async (id) => {
    try {
      await deleteSubtask(id);
      setSubtasks(subtasks.filter(s => s.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return null;
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  return (
    <div className={`todo-item-container ${todo.completed ? "completed" : ""}`}>
      <div className={`todo-item${todo.completed ? " todo-completed" : ""}${deleting ? " todo-deleting" : ""}`}>
        {/* Checkbox */}
        <button
          className={`todo-check${todo.completed ? " checked" : ""}`}
          onClick={() => onToggle(todo)}
          aria-label={todo.completed ? "Mark incomplete" : "Mark complete"}
        >
          {todo.completed && <span className="check-icon">✓</span>}
        </button>

        {/* Content */}
        <div className="todo-content">
          {isEditing ? (
            <div className="todo-edit-area">
              <input
                ref={inputRef}
                type="text"
                className="todo-edit-input"
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                onKeyDown={handleKeyDown}
                maxLength={200}
              />
              <div className="edit-actions">
                <button
                  className="btn-save"
                  onClick={handleSave}
                  disabled={saving || !editText.trim()}
                >
                  {saving ? <span className="btn-spinner small" /> : "Save"}
                </button>
                <button
                  className="btn-cancel"
                  onClick={() => {
                    setEditText(todo.title);
                    setIsEditing(false);
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              <span
                className="todo-title"
                onDoubleClick={() => !todo.completed && setIsEditing(true)}
                title="Double-click to edit"
              >
                {todo.title}
              </span>
              <div className="todo-meta">
                {todo.priority && (
                  <span className={`priority-badge ${todo.priority.toLowerCase()}`}>
                    {todo.priority}
                  </span>
                )}
                {todo.tags && todo.tags.length > 0 && (
                  <div className="todo-tags">
                    {todo.tags.map((tag, idx) => (
                      <span key={idx} className="tag-badge">
                        #{typeof tag === 'string' ? tag : tag.name}
                      </span>
                    ))}
                  </div>
                )}
                {todo.created_at && (
                  <span className="todo-date">{formatDate(todo.created_at)}</span>
                )}
              </div>
            </>
          )}
        </div>

        {/* Actions */}
        {!isEditing && (
          <div className="todo-actions">
            <button
              className="action-btn edit-btn"
              onClick={() => setIsEditing(true)}
              disabled={todo.completed}
              title="Edit task"
            >
              ✏
            </button>
            <button
              className={`action-btn delete-btn${deleting ? " loading" : ""}`}
              onClick={handleDelete}
              disabled={deleting}
              title="Delete task"
            >
              {deleting ? <span className="btn-spinner small" /> : "🗑"}
            </button>
          </div>
        )}
      </div>

      {/* Subtasks Section */}
      <div className="subtasks-section">
        <div className="subtasks-list">
          {subtasks.map((sub) => (
            <div key={sub.id} className={`subtask-item ${sub.completed ? "subtask-completed" : ""}`}>
              <button
                className={`subtask-check ${sub.completed ? "checked" : ""}`}
                onClick={() => handleToggleSubtask(sub.id)}
              >
                {sub.completed && "✓"}
              </button>
              
              <div className="subtask-content">
                {editingSubtaskId === sub.id ? (
                  <input
                    autoFocus
                    className="subtask-edit-input"
                    value={subtaskEditText}
                    onChange={(e) => setSubtaskEditText(e.target.value)}
                    onBlur={() => handleSaveSubtask(sub.id, sub.completed)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSaveSubtask(sub.id, sub.completed);
                      if (e.key === "Escape") setEditingSubtaskId(null);
                    }}
                  />
                ) : (
                  <span 
                    className="subtask-title"
                    onDoubleClick={() => handleEditSubtask(sub)}
                  >
                    {sub.title}
                  </span>
                )}
              </div>

              <div className="subtask-actions">
                <button 
                  className="subtask-action-btn delete" 
                  onClick={() => handleDeleteSubtask(sub.id)}
                  title="Delete subtask"
                >
                  ×
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Add Subtask Input */}
        <form className="add-subtask-form" onSubmit={handleAddSubtask}>
          <span className="add-subtask-icon">+</span>
          <input
            type="text"
            className="add-subtask-input"
            placeholder="Add subtask..."
            value={newSubtaskText}
            onChange={(e) => setNewSubtaskText(e.target.value)}
            disabled={todo.completed}
          />
        </form>
      </div>
    </div>
  );
}