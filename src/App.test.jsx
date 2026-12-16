import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App.jsx';

// A tiny in-memory stand-in for NodeBackend, served through a mocked fetch
function fakeApi(initial = []) {
  let tasks = initial.map((task) => ({ ...task }));
  let nextId = 100;

  const json = (status, body) =>
    Promise.resolve(new Response(body === undefined ? null : JSON.stringify(body), { status }));

  return vi.fn((url, options = {}) => {
    const method = options.method ?? 'GET';
    const id = decodeURIComponent(url.split('/api/tasks/')[1] ?? '');
    const body = options.body ? JSON.parse(options.body) : {};

    if (method === 'GET') return json(200, tasks);
    if (method === 'POST') {
      if (!body.title?.trim()) return json(400, { error: 'Validation failed', errors: { title: 'is required' } });
      const task = { id: String(nextId++), title: body.title, done: false };
      tasks.push(task);
      return json(201, task);
    }
    if (method === 'PATCH') {
      tasks = tasks.map((t) => (t.id === id ? { ...t, ...body } : t));
      return json(200, tasks.find((t) => t.id === id));
    }
    if (method === 'DELETE') {
      tasks = tasks.filter((t) => t.id !== id);
      return json(204);
    }
    return json(405, { error: 'Method not allowed' });
  });
}

describe('App', () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows tasks from the API with a summary', async () => {
    vi.stubGlobal('fetch', fakeApi([
      { id: '1', title: 'Write tests', done: true },
      { id: '2', title: 'Ship it', done: false },
    ]));
    render(<App />);

    expect(await screen.findByText('Ship it')).toBeInTheDocument();
    expect(screen.getByText('Write tests')).toBeInTheDocument();
    expect(screen.getByText('1 open · 1 done')).toBeInTheDocument();
  });

  it('adds a task and clears the input', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('fetch', fakeApi());
    render(<App />);
    await screen.findByText('No tasks yet. Add one above.');

    const input = screen.getByLabelText('New task');
    await user.type(input, 'Book the venue');
    await user.click(screen.getByRole('button', { name: 'Add' }));

    expect(await screen.findByText('Book the venue')).toBeInTheDocument();
    expect(input).toHaveValue('');
    expect(screen.getByText('1 open · 0 done')).toBeInTheDocument();
  });

  it('does not submit a blank task', async () => {
    const user = userEvent.setup();
    const fetch = fakeApi();
    vi.stubGlobal('fetch', fetch);
    render(<App />);
    await screen.findByText('No tasks yet. Add one above.');

    await user.type(screen.getByLabelText('New task'), '   ');
    expect(screen.getByRole('button', { name: 'Add' })).toBeDisabled();
    expect(fetch).toHaveBeenCalledTimes(1); // only the initial load
  });

  it('marks a task done and filters by status', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('fetch', fakeApi([
      { id: '1', title: 'Order pallets', done: false },
      { id: '2', title: 'Label boxes', done: false },
    ]));
    render(<App />);

    await user.click(await screen.findByLabelText('Order pallets'));
    await waitFor(() => expect(screen.getByLabelText('Order pallets')).toBeChecked());
    expect(screen.getByText('1 open · 1 done')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Open' }));
    const list = screen.getByRole('list');
    expect(within(list).queryByText('Order pallets')).not.toBeInTheDocument();
    expect(within(list).getByText('Label boxes')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Done' }));
    expect(within(screen.getByRole('list')).getByText('Order pallets')).toBeInTheDocument();
  });

  it('deletes a task', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('fetch', fakeApi([{ id: '1', title: 'Old idea', done: false }]));
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Delete "Old idea"' }));
    expect(await screen.findByText('No tasks yet. Add one above.')).toBeInTheDocument();
  });

  it('explains when the API cannot be reached, and retries', async () => {
    const user = userEvent.setup();
    const working = fakeApi([{ id: '1', title: 'Back online', done: false }]);
    const fetch = vi.fn().mockRejectedValueOnce(new TypeError('Failed to fetch')).mockImplementation(working);
    vi.stubGlobal('fetch', fetch);
    render(<App />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the API');
    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('Back online')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows validation errors from the API', async () => {
    const user = userEvent.setup();
    const api = fakeApi();
    const fetch = vi.fn((url, options) =>
      options?.method === 'POST'
        ? Promise.resolve(new Response(JSON.stringify({ error: 'Validation failed', errors: { title: 'must be at most 200 characters' } }), { status: 400 }))
        : api(url, options),
    );
    vi.stubGlobal('fetch', fetch);
    render(<App />);
    await screen.findByText('No tasks yet. Add one above.');

    await user.type(screen.getByLabelText('New task'), 'Too long, says the server');
    await user.click(screen.getByRole('button', { name: 'Add' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('title must be at most 200 characters');
    expect(screen.getByLabelText('New task')).toHaveValue('Too long, says the server');
  });
});
