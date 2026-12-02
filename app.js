"use strict";

const todoForm = document.querySelector("#todo-form");
const todoInput = document.querySelector("#todo-input");
const todoList = document.querySelector("#todo-list");
const totalCount = document.querySelector("#total-count");
const pendingCount = document.querySelector("#pending-count");
const formError = document.querySelector("#form-error");
const focusTaskSelect = document.querySelector("#focus-task");
const testModeInput = document.querySelector("#test-mode");
const timerDisplay = document.querySelector("#timer-display");
const timerStatus = document.querySelector("#timer-status");
const timerStartButton = document.querySelector("#timer-start");
const timerPauseButton = document.querySelector("#timer-pause");
const timerResumeButton = document.querySelector("#timer-resume");
const timerResetButton = document.querySelector("#timer-reset");

let todos = [];
let nextId = 1;
let timerState = "idle";
let focusTaskId = null;
let timerInterval = null;
let timerDeadline = 0;
let remainingMs = 25 * 60 * 1000;

const POMODORO_DURATION_MS = 25 * 60 * 1000;
const TEST_DURATION_MS = 10 * 1000;

function isFocusLocked() {
  return timerState === "running" || timerState === "paused";
}

function getTimerDuration() {
  return testModeInput.checked ? TEST_DURATION_MS : POMODORO_DURATION_MS;
}

function renderFocusOptions() {
  const unfinishedTodos = todos.filter((todo) => !todo.completed);
  const selectedId = isFocusLocked() ? String(focusTaskId) : focusTaskSelect.value;
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = unfinishedTodos.length
    ? "請選擇未完成任務"
    : "目前沒有未完成任務";

  focusTaskSelect.replaceChildren(placeholder);

  unfinishedTodos.forEach((todo) => {
    const option = document.createElement("option");
    option.value = String(todo.id);
    option.textContent = todo.text;
    focusTaskSelect.append(option);
  });

  focusTaskSelect.value = unfinishedTodos.some((todo) => String(todo.id) === selectedId)
    ? selectedId
    : "";
  focusTaskSelect.disabled = isFocusLocked() || unfinishedTodos.length === 0;
}

function renderTimerDisplay() {
  const totalSeconds = Math.ceil(remainingMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  timerDisplay.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function renderTimerControls() {
  const locked = isFocusLocked();
  const hasSelection = focusTaskSelect.value !== "";

  testModeInput.disabled = locked;
  timerStartButton.disabled = locked || timerState === "completed" || !hasSelection;
  timerPauseButton.disabled = timerState !== "running";
  timerResumeButton.disabled = timerState !== "paused";
  timerResetButton.disabled = timerState === "idle";

  if (timerState === "running") {
    const focusTask = todos.find((todo) => todo.id === focusTaskId);
    timerStatus.textContent = `專注中：${focusTask ? focusTask.text : "目標任務"}`;
  } else if (timerState === "paused") {
    const focusTask = todos.find((todo) => todo.id === focusTaskId);
    timerStatus.textContent = `已暫停：${focusTask ? focusTask.text : "目標任務"}（專注目標已鎖定）`;
  } else if (timerState === "completed") {
    timerStatus.textContent = "專注完成！";
  } else if (!todos.some((todo) => !todo.completed)) {
    timerStatus.textContent = "請先新增一項未完成任務。";
  } else if (!hasSelection) {
    timerStatus.textContent = "請選擇一項未完成任務，準備開始專注。";
  } else {
    timerStatus.textContent = "準備就緒，按「開始」開始專注。";
  }
}

function updateCounts() {
  const unfinished = todos.filter((todo) => !todo.completed).length;
  totalCount.textContent = String(todos.length);
  pendingCount.textContent = String(unfinished);
}

function renderTodos() {
  todoList.replaceChildren();

  todos.forEach((todo) => {
    const item = document.createElement("li");
    item.className = `todo-item${todo.completed ? " completed" : ""}`;

    const text = document.createElement("span");
    text.className = "todo-text";
    text.textContent = todo.text;

    const statusButton = document.createElement("button");
    statusButton.type = "button";
    statusButton.className = "status-button";
    statusButton.textContent = todo.completed ? "恢復" : "完成";
    statusButton.setAttribute(
      "aria-label",
      todo.completed ? `恢復「${todo.text}」為未完成` : `標記「${todo.text}」為完成`
    );
    statusButton.disabled = isFocusLocked() && todo.id === focusTaskId;
    statusButton.addEventListener("click", () => {
      if (isFocusLocked() && todo.id === focusTaskId) {
        return;
      }

      todo.completed = !todo.completed;
      renderTodos();
    });

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-button";
    deleteButton.textContent = "刪除";
    deleteButton.setAttribute("aria-label", `刪除「${todo.text}」`);
    deleteButton.disabled = isFocusLocked() && todo.id === focusTaskId;
    deleteButton.addEventListener("click", () => {
      if (isFocusLocked() && todo.id === focusTaskId) {
        return;
      }

      todos = todos.filter((currentTodo) => currentTodo.id !== todo.id);
      renderTodos();
    });

    item.append(text, statusButton, deleteButton);
    todoList.append(item);
  });

  updateCounts();
  renderFocusOptions();
  renderTimerControls();
}

function clearTimerInterval() {
  if (timerInterval !== null) {
    window.clearInterval(timerInterval);
    timerInterval = null;
  }
}

function completeTimer() {
  clearTimerInterval();
  timerState = "completed";
  timerDeadline = 0;
  remainingMs = 0;
  focusTaskId = null;
  renderTimerDisplay();
  renderTodos();
}

function updateTimer() {
  if (timerState !== "running") {
    return;
  }

  remainingMs = Math.max(0, timerDeadline - Date.now());
  renderTimerDisplay();

  if (remainingMs === 0) {
    completeTimer();
  }
}

function startTimerInterval() {
  if (timerInterval !== null) {
    return;
  }

  timerInterval = window.setInterval(updateTimer, 200);
}

function startTimer() {
  if (timerState !== "idle" || !focusTaskSelect.value) {
    return;
  }

  const focusTask = todos.find(
    (todo) => String(todo.id) === focusTaskSelect.value && !todo.completed
  );
  if (!focusTask) {
    renderFocusOptions();
    renderTimerControls();
    return;
  }

  focusTaskId = focusTask.id;
  timerState = "running";
  remainingMs = getTimerDuration();
  timerDeadline = Date.now() + remainingMs;
  renderTodos();
  updateTimer();
  startTimerInterval();
}

function pauseTimer() {
  if (timerState !== "running") {
    return;
  }

  remainingMs = Math.max(0, timerDeadline - Date.now());
  renderTimerDisplay();
  if (remainingMs === 0) {
    completeTimer();
    return;
  }

  clearTimerInterval();
  timerState = "paused";
  renderTodos();
}

function resumeTimer() {
  if (timerState !== "paused") {
    return;
  }

  timerState = "running";
  timerDeadline = Date.now() + remainingMs;
  renderTimerControls();
  updateTimer();
  startTimerInterval();
}

function resetTimer() {
  clearTimerInterval();
  timerState = "idle";
  focusTaskId = null;
  timerDeadline = 0;
  remainingMs = getTimerDuration();
  renderTimerDisplay();
  renderTodos();
}

focusTaskSelect.addEventListener("change", renderTimerControls);
testModeInput.addEventListener("change", () => {
  if (isFocusLocked()) {
    testModeInput.checked = !testModeInput.checked;
    return;
  }

  if (timerState === "idle") {
    remainingMs = getTimerDuration();
    renderTimerDisplay();
  }
});
timerStartButton.addEventListener("click", startTimer);
timerPauseButton.addEventListener("click", pauseTimer);
timerResumeButton.addEventListener("click", resumeTimer);
timerResetButton.addEventListener("click", resetTimer);

todoForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const text = todoInput.value.trim();

  if (!text) {
    formError.textContent = "請輸入待辦事項內容。";
    todoInput.focus();
    return;
  }

  todos.push({
    id: nextId++,
    text,
    completed: false,
  });

  todoInput.value = "";
  formError.textContent = "";
  todoInput.focus();
  renderTodos();
});

todoInput.addEventListener("input", () => {
  if (todoInput.value.trim()) {
    formError.textContent = "";
  }
});

renderTodos();
