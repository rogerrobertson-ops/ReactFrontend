import { useEffect, useState } from 'react';
import { createTask, deleteTask, listTasks, updateTask } from './api.js';
import TaskForm from './components/TaskForm.jsx';
import TaskItem from './components/TaskItem.jsx';
import './App.css';

const FILTERS = {
  all: { label: 'All', test: () => true },
  open: { label: 'Open', test: (task) => !task.done },
  done: { label: 'Done', test: (task) => task.done },
};

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all');
  const [reloads, setReloads] = useState(0);

  // Load tasks on start and on each Retry. State is only set once the request settles,
  // and ignored if the component has gone away in the meantime.
  useEffect(() => {
    let active = true;
    listTasks()
      .then((loaded) => {
        if (!active) return;
        setTasks(loaded);
        setError(null);
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [reloads]);

  function retry() {
    setLoading(true);
    setReloads((n) => n + 1);
  }

  // Runs an API call, reports failures in the banner, and returns whether it worked
  async function attempt(action) {
    try {
      await action();
      setError(null);
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  }

  const handleAdd = (title) =>
    attempt(async () => {
      const created = await createTask(title);
      setTasks((current) => [...current, created]);
    });

  const handleToggle = (task) =>
    attempt(async () => {
      const updated = await updateTask(task.id, { done: !task.done });
      setTasks((current) => current.map((t) => (t.id === updated.id ? updated : t)));
    });

  const handleDelete = (task) =>
    attempt(async () => {
      await deleteTask(task.id);
      setTasks((current) => current.filter((t) => t.id !== task.id));
    });

  const openCount = tasks.filter((task) => !task.done).length;
  const visible = tasks.filter(FILTERS[filter].test);

  return (
    <main className="app">
      <header>
        <h1>Tasks</h1>
        <p className="summary" aria-live="polite">
          {loading ? 'Loading…' : `${openCount} open · ${tasks.length - openCount} done`}
        </p>
      </header>

      {error && (
        <div className="error" role="alert">
          <span>{error}</span>
          <button type="button" onClick={retry}>
            Retry
          </button>
        </div>
      )}

      <TaskForm onAdd={handleAdd} />

      <nav className="filters" aria-label="Filter tasks">
        {Object.entries(FILTERS).map(([key, { label }]) => (
          <button
            key={key}
            type="button"
            aria-pressed={filter === key}
            className={filter === key ? 'active' : undefined}
            onClick={() => setFilter(key)}
          >
            {label}
          </button>
        ))}
      </nav>

      {!loading && visible.length === 0 ? (
        <p className="empty">{tasks.length === 0 ? 'No tasks yet. Add one above.' : 'Nothing here.'}</p>
      ) : (
        <ul className="tasks">
          {visible.map((task) => (
            <TaskItem key={task.id} task={task} onToggle={handleToggle} onDelete={handleDelete} />
          ))}
        </ul>
      )}
    </main>
  );
}
