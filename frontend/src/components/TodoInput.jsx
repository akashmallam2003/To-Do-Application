import { useState } from "react";

export default function TodoInput({ onAdd }) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [priority, setPriority] = useState("Medium");
  const [tagsInput, setTagsInput] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setLoading(true);
    try {
      const tags = tagsInput.split(",").map(t => t.trim()).filter(t => t !== "");
      await onAdd(text.trim(), priority, tags);
      setText("");
      setPriority("Medium");
      setTagsInput("");
    } finally {
      setLoading(false);
    }
  };

  
  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      handleSubmit(e);
    }
  };

  return (
    <form className="todo-input-form" onSubmit={handleSubmit}>
      <div className="todo-input-wrapper">
        <input
          id="new-todo"
          type="text"
          className="todo-input"
          placeholder="Add a new task..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={200}
          autoComplete="off"
        />
        <input
          id="tags-input"
          type="text"
          className="tags-input"
          placeholder="Tags (comma separated)..."
          value={tagsInput}
          onChange={(e) => setTagsInput(e.target.value)}
          onKeyDown={handleKeyDown}
          autoComplete="off"
        />
        <div className="priority-selector">
          {["Low", "Medium", "High"].map((p) => (
            <button
              key={p}
              type="button"
              className={`priority-btn ${p.toLowerCase()} ${priority === p ? "active" : ""}`}
              onClick={() => setPriority(p)}
            >
              {p}
            </button>
          ))}
        </div>
        <button
          id="add-todo-btn"
          type="submit"
          className={`btn-add${loading ? " btn-loading" : ""}${!text.trim() ? " btn-disabled" : ""}`}
          disabled={loading || !text.trim()}
        >
          {loading ? <span className="btn-spinner small" /> : (
            <>
              <span className="add-plus">+</span>
              Add Task
            </>
          )}
        </button>
      </div>
    </form>
  );
}
