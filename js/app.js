const STORAGE_KEY = "rgr-pi141-pi142-students";
const rows = document.querySelector("#studentRows");
const form = document.querySelector("#studentForm");
const submitButton = document.querySelector("#submitButton");
const cancelButton = document.querySelector("#cancelButton");
const formTitle = document.querySelector("#form-title");
const formMode = document.querySelector("#formMode");
const counter = document.querySelector("#counter");
const status = document.querySelector("#status");

let students = [];
let editingId = null;

const fields = ["name", "age", "gender", "height", "phone", "email"];

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
}

function render() {
  counter.textContent = `Записей: ${students.length}`;
  if (!students.length) {
    rows.innerHTML = '<tr><td colspan="7" class="loading">Список пока пуст. Добавьте первую запись.</td></tr>';
    return;
  }

  rows.innerHTML = students.map(student => {
    const email = String(student.email || "").trim();
    const contact = email
      ? `<a class="contact" href="mailto:${encodeURIComponent(email)}">Связаться ↗</a>`
      : '<span class="contact disabled" title="Добавьте e-mail в форме">Не указан</span>';
    return `<tr>
      <td>${escapeHTML(student.name)}</td>
      <td>${escapeHTML(student.age || "—")}</td>
      <td>${escapeHTML(student.gender || "—")}</td>
      <td>${student.height ? `${escapeHTML(student.height)} см` : "—"}</td>
      <td>${escapeHTML(student.phone || "—")}</td>
      <td>${contact}</td>
      <td><div class="actions">
        <button class="icon-button" type="button" data-action="edit" data-id="${student.id}" aria-label="Редактировать" title="Редактировать">✎</button>
        <button class="icon-button delete" type="button" data-action="delete" data-id="${student.id}" aria-label="Удалить" title="Удалить">⌫</button>
      </div></td>
    </tr>`;
  }).join("");
}

function resetForm() {
  form.reset();
  editingId = null;
  submitButton.textContent = "Добавить";
  cancelButton.hidden = true;
  formTitle.textContent = "Добавить студента";
  formMode.textContent = "НОВАЯ ЗАПИСЬ";
}

function startEdit(id) {
  const student = students.find(item => item.id === id);
  if (!student) return;
  fields.forEach(field => { form.elements[field].value = student[field] || ""; });
  editingId = id;
  submitButton.textContent = "Сохранить";
  cancelButton.hidden = false;
  formTitle.textContent = "Редактировать студента";
  formMode.textContent = "РЕЖИМ РЕДАКТИРОВАНИЯ";
  status.textContent = "";
  form.elements.name.focus();
  form.scrollIntoView({ behavior: "smooth", block: "center" });
}

rows.addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const id = Number(button.dataset.id);
  if (button.dataset.action === "edit") startEdit(id);
  if (button.dataset.action === "delete") {
    const student = students.find(item => item.id === id);
    if (!student || !confirm(`Удалить запись «${student.name}»?`)) return;
    students = students.filter(item => item.id !== id);
    if (editingId === id) resetForm();
    persist();
    render();
    status.textContent = "Запись удалена.";
  }
});

form.addEventListener("submit", event => {
  event.preventDefault();
  const data = Object.fromEntries(fields.map(field => [field, form.elements[field].value.trim()]));
  if (!data.name) return;
  if (editingId !== null) {
    students = students.map(item => item.id === editingId ? { ...item, ...data } : item);
    status.textContent = "Изменения сохранены.";
  } else {
    const nextId = Math.max(0, ...students.map(item => Number(item.id) || 0)) + 1;
    students.push({ id: nextId, ...data });
    status.textContent = "Студент добавлен.";
  }
  persist();
  render();
  resetForm();
});

cancelButton.addEventListener("click", () => {
  resetForm();
  status.textContent = "Редактирование отменено.";
});

async function init() {
  try {
    const response = await fetch("data/students.json");
    if (!response.ok) throw new Error("Не удалось загрузить students.json");
    const initialData = await response.json();
    const savedData = localStorage.getItem(STORAGE_KEY);
    students = savedData ? JSON.parse(savedData) : initialData;
    if (!Array.isArray(students)) students = initialData;
    render();
  } catch (error) {
    rows.innerHTML = '<tr><td colspan="7" class="loading">Не удалось загрузить данные. Запустите проект через локальный веб-сервер — инструкция в README.</td></tr>';
    counter.textContent = "Ошибка загрузки";
    console.error(error);
  }
}

init();
