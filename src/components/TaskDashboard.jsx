// src/TaskDashboard.jsx
import {
  useState,
  useRef,
  useEffect,
  useActionState,
  useOptimistic,
  useTransition,
  forwardRef,
  useImperativeHandle,
} from "react";
import { useFormStatus } from "react-dom";
import { useCompletedTasksStore, incrementCompletedCount } from "../taskStore";

const initialTasks = [
  { id: 1, title: "Aprender useActionState", done: false },
  { id: 2, title: "Leer docs de React 19", done: true },
];

// ---------- 1) Form action con useActionState ----------
// Maneja el envío del form y actualiza el estado REAL de tareas
function createAddTaskAction(setTasks) {
  return async function addTaskAction(previousCount, formData) {
    const title = formData.get("title")?.trim() ?? "";
    if (!title) return previousCount;

    // simulamos delay de servidor
    await new Promise((resolve) => setTimeout(resolve, 500));

    setTasks((prev) => {
      const maxId = prev.reduce(
        (max, task) => (task.id > max ? task.id : max),
        0
      );
      const newId = maxId + 1;
      return [...prev, { id: newId, title, done: false }];
    });

    return previousCount + 1; // solo un contador
  };
}

// ---------- 2) Botón que usa useFormStatus ----------
function SubmitButton({ children }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending}>
      {pending ? "Guardando..." : children}
    </button>
  );
}

// ---------- 3) Input controlable con useImperativeHandle ----------
const TaskInput = forwardRef(function TaskInput(props, ref) {
  const [value, setValue] = useState("");
  const innerRef = useRef(null);

  useImperativeHandle(ref, () => ({
    focus() {
      innerRef.current?.focus();
    },
    clear() {
      setValue("");
      innerRef.current?.focus();
    },
  }));

  return (
    <input
      {...props}
      ref={innerRef}
      value={value}
      onChange={(e) => setValue(e.target.value)}
    />
  );
});

// ---------- 4) Stats globales con useSyncExternalStore ----------
function CompletedTasksStats() {
  const { completedCount } = useCompletedTasksStore();

  return (
    <p style={{ fontSize: "0.9rem", opacity: 0.7, marginTop: "0.5rem" }}>
      Tareas marcadas como completadas (global store):{" "}
      <strong>{completedCount}</strong>
    </p>
  );
}

// ---------- 5) Componente principal ----------
export default function TaskDashboard() {
  // Estado REAL de tareas
  const [tasks, setTasks] = useState(initialTasks);

  // Form action con useActionState (devuelve solo un contador)
  const addTaskAction = createAddTaskAction(setTasks);
  const [addCount, addTaskFormAction] = useActionState(addTaskAction, 0);

  // Estado OPTIMISTA basado en tasks reales
  const [optimisticTasks, updateOptimisticTask] = useOptimistic(
    tasks,
    (currentTasks, updatedTask) =>
      currentTasks.map((t) => (t.id === updatedTask.id ? updatedTask : t))
  );

  // Transition para las updates optimistas
  const [isPending, startTransition] = useTransition();

  // Ref al input para usar los métodos imperativos
  const titleInputRef = useRef(null);

  // En el primer render, foco automático en el input
  useEffect(() => {
    titleInputRef.current?.focus();
  }, []);

  // Cada vez que se agrega una tarea, limpiamos el input
  useEffect(() => {
    if (addCount > 0) {
      titleInputRef.current?.clear();
    }
  }, [addCount]);

  function toggleTask(task) {
    const updated = { ...task, done: !task.done };

    // 1) Versión OPTIMISTA dentro de una transición
    startTransition(() => {
      updateOptimisticTask(updated);
    });

    // 2) Simulamos guardar en "servidor" y luego actualizamos estado REAL
    (async () => {
      await new Promise((r) => setTimeout(r, 400));

      setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));

      // Si pasó de no done -> done, actualizamos el store global
      if (!task.done && updated.done) {
        incrementCompletedCount();
      }
    })();
  }

  return (
    <div style={{ display: "grid", gap: "1.5rem"}}>
      {/* FORM + useActionState + useFormStatus + useImperativeHandle */}
      <section
        style={{
          border: "1px solid #ddd",
          padding: "1rem",
          borderRadius: 8,
        }}
      >
        <h2>Nueva tarea</h2>
        <form action={addTaskFormAction}>
          <TaskInput
            ref={titleInputRef}
            name="title"
            placeholder="Escribe una tarea..."
            style={{
              padding: "0.5rem",
              width: "90%",
              marginBottom: "0.5rem",
            }}
          />
          <SubmitButton>Agregar</SubmitButton>
        </form>
        <small style={{ opacity: 0.7 }}>Tareas agregadas: {addCount}</small>
        <CompletedTasksStats />
      </section>

      {/* LISTA + useOptimistic + useTransition + store global */}
      <section
        style={{
          border: "1px solid #ddd",
          padding: "1rem",
          borderRadius: 8,
        }}
      >
        <h2>Tareas</h2>
        {optimisticTasks.length === 0 && <p>No hay tareas todavía.</p>}
        <ul style={{ listStyle: "none", padding: 0 }}>
          {optimisticTasks.map((task) => (
            <li
              key={task.id}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 8,
                opacity: isPending ? 0.9 : 1,
              }}
            >
              <label
                style={{
                  display: "flex",
                  gap: 8,
                  alignItems: "center",
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={task.done}
                  onChange={() => toggleTask(task)}
                />
                <span
                  style={{
                    textDecoration: task.done ? "line-through" : "none",
                  }}
                >
                  {task.title}
                </span>
              </label>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
