export const demoFiles = [
  {
    path: "README.md",
    content:
      "# Atlas Tasks\n\nA small task API built with TypeScript and Express.\n\n## Run\n\nnpm install\nnpm run dev\n\n## Structure\n\nserver/index.ts starts the API.\nserver/routes/tasks.ts validates and handles task requests.\nserver/store.ts is an in-memory data store.\nsrc/App.tsx renders the task dashboard.\n\nThis demo does not implement login or payment. Tasks reset when the server restarts.\n",
  },
  {
    path: "package.json",
    content: JSON.stringify(
      {
        name: "atlas-tasks",
        scripts: {
          dev: "tsx server/index.ts",
          test: "vitest run",
          build: "tsc",
        },
        dependencies: { express: "^5.1.0", react: "^19.0.0" },
        devDependencies: { typescript: "^5.9.0", vitest: "^3.0.0" },
      },
      null,
      2,
    ),
  },
  {
    path: "server/index.ts",
    content:
      "import express from 'express'\nimport { taskRouter } from './routes/tasks'\n\nconst app = express()\napp.use(express.json())\napp.use('/api/tasks', taskRouter)\n\napp.listen(3000, () => {\n  console.log('Atlas Tasks API running on port 3000')\n})\n",
  },
  {
    path: "server/routes/tasks.ts",
    content:
      "import { Router } from 'express'\nimport { listTasks, createTask, completeTask } from '../store'\n\nexport const taskRouter = Router()\n\ntaskRouter.get('/', (_req, res) => {\n  res.json(listTasks())\n})\n\ntaskRouter.post('/', (req, res) => {\n  const title = String(req.body.title ?? '').trim()\n  if (!title || title.length > 120) {\n    res.status(400).json({ error: 'Title must be 1-120 characters' })\n    return\n  }\n  res.status(201).json(createTask(title))\n})\n\ntaskRouter.patch('/:id/complete', (req, res) => {\n  const task = completeTask(req.params.id)\n  if (!task) { res.status(404).json({ error: 'Not found' }); return }\n  res.json(task)\n})\n",
  },
  {
    path: "server/store.ts",
    content:
      "import { randomUUID } from 'node:crypto'\nimport type { Task } from '../shared/types'\n\nconst tasks: Task[] = []\n\nexport function listTasks(): Task[] {\n  return tasks.map(task => ({ ...task }))\n}\n\nexport function createTask(title: string): Task {\n  const task: Task = { id: randomUUID(), title, done: false }\n  tasks.push(task)\n  return { ...task }\n}\n\nexport function completeTask(id: string): Task | undefined {\n  const task = tasks.find(item => item.id === id)\n  if (task) task.done = true\n  return task ? { ...task } : undefined\n}\n",
  },
  {
    path: "shared/types.ts",
    content:
      "export interface Task {\n  id: string\n  title: string\n  done: boolean\n}\n",
  },
  {
    path: "src/App.tsx",
    content:
      "import { useEffect, useState } from 'react'\nimport type { Task } from '../shared/types'\nimport { fetchTasks } from './api'\nimport './styles.css'\n\nexport default function App() {\n  const [tasks, setTasks] = useState<Task[]>([])\n  const [error, setError] = useState('')\n  useEffect(() => {\n    fetchTasks().then(setTasks).catch(() => setError('Cannot load tasks'))\n  }, [])\n  return <main>\n    <h1>Atlas Tasks</h1>\n    {error && <p role=\"alert\">{error}</p>}\n    {tasks.map(task => <p key={task.id}>{task.title}</p>)}\n  </main>\n}\n",
  },
  {
    path: "src/api.ts",
    content:
      "import type { Task } from '../shared/types'\n\nexport async function fetchTasks(): Promise<Task[]> {\n  const response = await fetch('/api/tasks')\n  if (!response.ok) throw new Error('Failed to load tasks')\n  return response.json()\n}\n",
  },
  {
    path: "src/styles.css",
    content:
      "body { margin: 0; background: #101820; color: #eee; font-family: system-ui; }\nmain { max-width: 800px; margin: auto; padding: 32px; }\n",
  },
  {
    path: "tests/store.test.ts",
    content:
      "import { expect, test } from 'vitest'\nimport { createTask, completeTask } from '../server/store'\n\ntest('creates and completes a task', () => {\n  const task = createTask('Read the source')\n  expect(task.done).toBe(false)\n  expect(completeTask(task.id)?.done).toBe(true)\n})\n",
  },
];
