import { useState } from 'react';

export const MAX_TITLE_LENGTH = 200;

export default function TaskForm({ onAdd }) {
  const [title, setTitle] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    setSaving(true);
    const added = await onAdd(trimmed);
    setSaving(false);
    if (added) setTitle('');
  }

  return (
    <form className="task-form" onSubmit={handleSubmit}>
      <label htmlFor="new-task" className="visually-hidden">
        New task
      </label>
      <input
        id="new-task"
        type="text"
        placeholder="What needs doing?"
        value={title}
        maxLength={MAX_TITLE_LENGTH}
        onChange={(event) => setTitle(event.target.value)}
        disabled={saving}
        autoComplete="off"
      />
      <button type="submit" disabled={saving || !title.trim()}>
        {saving ? 'Adding…' : 'Add'}
      </button>
    </form>
  );
}
