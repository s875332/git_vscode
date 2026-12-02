"use strict";

const todoForm = document.querySelector("#todo-form");
const todoInput = document.querySelector("#todo-input");
const todoList = document.querySelector("#todo-list");
const totalCount = document.querySelector("#total-count");
const pendingCount = document.querySelector("#pending-count");
const formError = document.querySelector("#form-error");

let todos = [];
let nextId = 1;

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
    statusButton.addEventListener("click", () => {
      todo.completed = !todo.completed;
      renderTodos();
    });

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-button";
    deleteButton.textContent = "刪除";
    deleteButton.setAttribute("aria-label", `刪除「${todo.text}」`);
    deleteButton.addEventListener("click", () => {
      todos = todos.filter((currentTodo) => currentTodo.id !== todo.id);
      renderTodos();
    });

    item.append(text, statusButton, deleteButton);
    todoList.append(item);
  });

  updateCounts();
}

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
