export default function TaskItem({ task, onToggle, onDelete }) {
  const checkboxId = `task-${task.id}`;
  return (
    <li className={task.done ? 'task done' : 'task'}>
      <input id={checkboxId} type="checkbox" checked={task.done} onChange={() => onToggle(task)} />
      <label htmlFor={checkboxId}>{task.title}</label>
      <button type="button" className="delete" onClick={() => onDelete(task)} aria-label={`Delete "${task.title}"`}>
        ×
      </button>
    </li>
  );
}
