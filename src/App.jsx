import { useEffect, useMemo, useState } from "react";
import {
  clearAuthToken,
  createTaskApi,
  deleteTaskApi,
  fetchTasks,
  getAuthToken,
  loginUserApi,
  registerUserApi,
  updateTaskApi,
} from "./services/taskApi";

function normalizeTasks(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.tasks)) return payload.tasks;
  return [];
}

export default function App() {
  const [token, setToken] = useState(() => getAuthToken());
  const [authMode, setAuthMode] = useState("login"); // "login" | "register"

  // Auth form states
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // Task states
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");
  const [filter, setFilter] = useState("ALL"); // ALL | ACTIVE | COMPLETED
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [loadingTasks, setLoadingTasks] = useState(false);

  // Feedback states
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function handleUnauthorized(err) {
    const msg = err?.message || "";
    if (msg.includes("401")) {
      clearAuthToken();
      setToken("");
      setTasks([]);
      setAuthMode("login");
      setError("Session expire ho gaya ya token invalid hai. Dobara login karo.");
      return true;
    }
    return false;
  }

  async function loadTasks() {
    setLoadingTasks(true);
    setError("");
    try {
      const data = await fetchTasks();
      setTasks(normalizeTasks(data));
    } catch (err) {
      if (!handleUnauthorized(err)) {
        setError(err.message || "Tasks load nahi ho paaye.");
      }
    } finally {
      setLoadingTasks(false);
    }
  }

  useEffect(() => {
    if (token) {
      loadTasks();
    } else {
      setTasks([]);
    }
  }, [token]);

  async function handleAuthSubmit(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    setAuthLoading(true);

    try {
      if (authMode === "register") {
        const res = await registerUserApi({ name, email, password });
        if (res?.token) {
          setToken(res.token);
          setMessage("Account ban gaya aur login ho gaya!");
        } else {
          setAuthMode("login");
          setPassword("");
          setMessage("Registration successful! Ab login karo.");
        }
      } else {
        const res = await loginUserApi({ email, password });
        const savedToken = res?.token || getAuthToken();
        if (!savedToken) {
          throw new Error("Login response mein token nahi mila.");
        }
        setToken(savedToken);
        setMessage("Login successful!");
      }
    } catch (err) {
      setError(err.message || "Authentication failed.");
    } finally {
      setAuthLoading(false);
    }
  }

  function handleLogout() {
    clearAuthToken();
    setToken("");
    setTasks([]);
    setPassword("");
    setEditingId(null);
    setError("");
    setMessage("Logout ho gaya.");
    setAuthMode("login");
  }

  async function handleAddTask(e) {
    e.preventDefault();
    if (!title.trim()) return;
    setError("");
    setMessage("");

    try {
      await createTaskApi({ title: title.trim() });
      setTitle("");
      setMessage("Task add ho gaya.");
      await loadTasks();
    } catch (err) {
      if (!handleUnauthorized(err)) {
        setError(err.message || "Task add nahi ho paaya.");
      }
    }
  }

  async function handleToggleComplete(task) {
    setError("");
    try {
      await updateTaskApi(task._id || task.id, {
        completed: !task.completed,
      });
      await loadTasks();
    } catch (err) {
      if (!handleUnauthorized(err)) {
        setError(err.message || "Task update nahi ho paaya.");
      }
    }
  }

  async function handleSaveEdit(id) {
    if (!editingTitle.trim()) return;
    setError("");
    try {
      await updateTaskApi(id, { title: editingTitle.trim() });
      setEditingId(null);
      setEditingTitle("");
      setMessage("Task update ho gaya.");
      await loadTasks();
    } catch (err) {
      if (!handleUnauthorized(err)) {
        setError(err.message || "Edit save nahi ho paaya.");
      }
    }
  }

  async function handleDeleteTask(id) {
    setError("");
    try {
      await deleteTaskApi(id);
      setMessage("Task delete ho gaya.");
      await loadTasks();
    } catch (err) {
      if (!handleUnauthorized(err)) {
        setError(err.message || "Task delete nahi ho paaya.");
      }
    }
  }

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => Boolean(t.completed)).length;
    const pending = total - completed;
    return { total, completed, pending };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const matchesFilter =
        filter === "ALL"
          ? true
          : filter === "COMPLETED"
          ? Boolean(t.completed)
          : !t.completed;
      const matchesSearch = (t.title || "")
        .toLowerCase()
        .includes(search.toLowerCase());
      return matchesFilter && matchesSearch;
    });
  }, [tasks, filter, search]);

  if (!token) {
    return (
      <div style={{ maxWidth: 420, margin: "60px auto", padding: 24 }}>
        <h2>Task 22 — Image/file upload with Multer to MERN Project</h2>
        <p>{authMode === "login" ? "Login (JWT)" : "Signup / Register"}</p>

        {message && <p style={{ color: "green" }}>{message}</p>}
        {error && <p style={{ color: "crimson" }}>{error}</p>}

        <form onSubmit={handleAuthSubmit} style={{ display: "grid", gap: 12 }}>
          {authMode === "register" && (
            <input
              type="text"
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          )}
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button type="submit" disabled={authLoading}>
            {authLoading
              ? "Please wait..."
              : authMode === "login"
              ? "Login"
              : "Create Account (Sign Up)"}
          </button>
        </form>

        <button
          type="button"
          style={{ marginTop: 12 }}
          onClick={() => {
            setError("");
            setMessage("");
            setAuthMode((prev) => (prev === "login" ? "register" : "login"));
          }}
        >
          {authMode === "login"
            ? "Naya account banana hai? Signup karo"
            : "Already account hai? Login karo"}
        </button>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 680, margin: "40px auto", padding: 24 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2>Task 22 — Image/file upload with Multer to MERN Project</h2>
        <button type="button" onClick={handleLogout}>
          Logout
        </button>
      </div>

      <p>
        JWT Active | Total: {stats.total} | Completed: {stats.completed} | Pending:{" "}
        {stats.pending}
      </p>

      {message && <p style={{ color: "green" }}>{message}</p>}
      {error && <p style={{ color: "crimson" }}>{error}</p>}

      <form onSubmit={handleAddTask} style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <input
          type="text"
          placeholder="Naya task likho..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          style={{ flex: 1 }}
        />
        <button type="submit">Add</button>
      </form>

      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <input
          type="text"
          placeholder="Search tasks..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ flex: 1 }}
        />
        {["ALL", "ACTIVE", "COMPLETED"].map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            style={{ fontWeight: filter === tab ? "bold" : "normal" }}
          >
            {tab}
          </button>
        ))}
      </div>

      {loadingTasks ? (
        <p>Tasks load ho rahe hain...</p>
      ) : filteredTasks.length === 0 ? (
        <p>Koi task nahi mila.</p>
      ) : (
        <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: 8 }}>
          {filteredTasks.map((task) => {
            const id = task._id || task.id;
            const isEditing = editingId === id;
            return (
              <li
                key={id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  border: "1px solid #444",
                  padding: 10,
                }}
              >
                <div style={{ display: "flex", gap: 8, alignItems: "center", flex: 1 }}>
                  <input
                    type="checkbox"
                    checked={Boolean(task.completed)}
                    onChange={() => handleToggleComplete(task)}
                  />
                  {isEditing ? (
                    <input
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                    />
                  ) : (
                    <span
                      style={{
                        textDecoration: task.completed ? "line-through" : "none",
                      }}
                    >
                      {task.title}
                    </span>
                  )}
                </div>

                <div style={{ display: "flex", gap: 6 }}>
                  {isEditing ? (
                    <button type="button" onClick={() => handleSaveEdit(id)}>
                      Save
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(id);
                        setEditingTitle(task.title || "");
                      }}
                    >
                      Edit
                    </button>
                  )}
                  <button type="button" onClick={() => handleDeleteTask(id)}>
                    Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}