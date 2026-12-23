import type { ProjectFiles } from "../../types";
import { configComment, escapeHtml } from "./common";
import type { FallbackConfig } from "./types";

export function renderTodo(config: FallbackConfig): ProjectFiles {
  const title = escapeHtml(config.title);
  const bodyClass = config.dark ? ' class="dark"' : "";

  const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  ${configComment(config)}
  <link rel="stylesheet" href="styles.css">
</head>
<body${bodyClass}>
  <main class="app">
    <header class="app-header">
      <div>
        <p class="eyebrow">今日待办</p>
        <h1>${title}</h1>
      </div>
      <div class="counter" aria-live="polite">
        <strong id="remainingCount">0</strong>
        <span>项未完成</span>
      </div>
    </header>

    <form id="todoForm" class="add-form" autocomplete="off">
      <input id="todoInput" type="text" placeholder="添加一个新任务…" maxlength="80" aria-label="新任务内容" />
      <button class="btn-primary" type="submit">添加</button>
    </form>

    <div class="filters" role="tablist" aria-label="筛选任务">
      <button class="filter active" type="button" data-filter="all">全部</button>
      <button class="filter" type="button" data-filter="active">进行中</button>
      <button class="filter" type="button" data-filter="done">已完成</button>
    </div>

    <ul id="todoList" class="todo-list" aria-live="polite"></ul>

    <div id="emptyState" class="empty-state" hidden>
      <div class="empty-icon" aria-hidden="true">✓</div>
      <p class="empty-title">这里空空如也</p>
      <p class="empty-sub">在上方输入框里添加第一个任务吧</p>
    </div>

    <footer class="app-footer">
      <span class="hint">点击圆圈标记完成，按 Enter 快速添加</span>
      <button id="clearDone" class="link-btn" type="button">清除已完成</button>
    </footer>
  </main>

  <script src="app.js"></script>
</body>
</html>
`;

  const css = `:root {
  --accent: ${config.accent};
  --accent-ink: #ffffff;
  --bg: #f4f6fb;
  --card: #ffffff;
  --text: #0f172a;
  --muted: #64748b;
  --border: #e2e8f0;
  --shadow: 0 24px 60px -30px rgba(15, 23, 42, 0.35);
}

body.dark {
  --bg: #0b1120;
  --card: #131d33;
  --text: #f1f5f9;
  --muted: #94a3b8;
  --border: #22304c;
  --shadow: 0 24px 60px -30px rgba(0, 0, 0, 0.8);
}

* { box-sizing: border-box; }
body {
  margin: 0;
  min-height: 100vh;
  display: flex; align-items: flex-start; justify-content: center;
  padding: 48px 18px;
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
  color: var(--text);
  background:
    radial-gradient(50% 40% at 85% 0%, color-mix(in srgb, var(--accent) 16%, transparent), transparent 70%),
    radial-gradient(40% 35% at 10% 100%, color-mix(in srgb, var(--accent) 12%, transparent), transparent 70%),
    var(--bg);
  line-height: 1.6;
}

.app {
  width: min(600px, 100%);
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 22px;
  box-shadow: var(--shadow);
  padding: 30px 28px 22px;
}

.app-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
.eyebrow {
  margin: 0 0 4px; font-size: 0.8rem; font-weight: 700; letter-spacing: 0.08em;
  text-transform: uppercase; color: var(--accent);
}
h1 { margin: 0; font-size: clamp(1.5rem, 4vw, 1.9rem); letter-spacing: -0.02em; }
.counter {
  text-align: right; padding: 8px 14px; border-radius: 14px;
  background: color-mix(in srgb, var(--accent) 10%, transparent);
  color: var(--accent); font-size: 0.82rem; white-space: nowrap;
}
.counter strong { display: block; font-size: 1.25rem; line-height: 1.1; }

.add-form { display: flex; gap: 10px; margin-top: 24px; }
.add-form input {
  flex: 1; min-width: 0; font: inherit; font-size: 0.98rem;
  padding: 12px 16px; border-radius: 13px; border: 1px solid var(--border);
  background: var(--bg); color: var(--text); outline: none;
  transition: border-color 0.18s ease, box-shadow 0.18s ease;
}
.add-form input:focus {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 18%, transparent);
}
.btn-primary {
  font: inherit; font-weight: 600; font-size: 0.95rem; cursor: pointer;
  padding: 12px 22px; border: 0; border-radius: 13px;
  background: var(--accent); color: var(--accent-ink);
  transition: transform 0.15s ease, filter 0.15s ease;
}
.btn-primary:hover { transform: translateY(-1px); filter: brightness(1.05); }
.btn-primary:active { transform: translateY(0); }

.filters { display: flex; gap: 8px; margin-top: 20px; flex-wrap: wrap; }
.filter {
  font: inherit; font-size: 0.86rem; font-weight: 600; cursor: pointer;
  padding: 6px 14px; border-radius: 999px; border: 1px solid var(--border);
  background: transparent; color: var(--muted);
  transition: all 0.16s ease;
}
.filter:hover { color: var(--text); border-color: var(--accent); }
.filter.active { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); }

.todo-list { list-style: none; margin: 18px 0 0; padding: 0; display: grid; gap: 10px; }
.todo-item {
  display: flex; align-items: center; gap: 12px;
  padding: 13px 14px; border-radius: 14px;
  background: var(--bg); border: 1px solid var(--border);
  animation: rise 0.22s ease both;
}
.todo-item:hover { border-color: color-mix(in srgb, var(--accent) 45%, var(--border)); }
@keyframes rise { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }

.check {
  width: 22px; height: 22px; flex: none; border-radius: 50%; cursor: pointer;
  border: 2px solid var(--accent); background: transparent; color: var(--accent-ink);
  display: grid; place-items: center; font-size: 12px; font-weight: 700; padding: 0;
  transition: background 0.16s ease;
}
.todo-item.done .check { background: var(--accent); }
.todo-text { flex: 1; min-width: 0; word-break: break-word; font-size: 0.96rem; }
.todo-item.done .todo-text { text-decoration: line-through; color: var(--muted); }
.remove {
  flex: none; width: 28px; height: 28px; border-radius: 9px; border: 0; cursor: pointer;
  background: transparent; color: var(--muted); font-size: 18px; line-height: 1;
  opacity: 0.55; transition: all 0.16s ease;
}
.remove:hover { background: #fee2e2; color: #dc2626; opacity: 1; }

.empty-state {
  margin-top: 18px; padding: 34px 16px; text-align: center;
  border: 1px dashed var(--border); border-radius: 16px;
}
.empty-icon {
  width: 42px; height: 42px; margin: 0 auto 10px; border-radius: 50%;
  display: grid; place-items: center;
  background: color-mix(in srgb, var(--accent) 14%, transparent); color: var(--accent);
  font-weight: 700;
}
.empty-title { margin: 0; font-weight: 600; }
.empty-sub { margin: 4px 0 0; color: var(--muted); font-size: 0.88rem; }

.app-footer {
  display: flex; justify-content: space-between; align-items: center; gap: 12px;
  margin-top: 18px; padding-top: 16px; border-top: 1px solid var(--border);
  color: var(--muted); font-size: 0.82rem;
}
.link-btn {
  font: inherit; color: var(--accent); background: transparent; border: 0;
  cursor: pointer; font-weight: 600; padding: 4px 6px; border-radius: 8px;
}
.link-btn:hover:not(:disabled) { background: color-mix(in srgb, var(--accent) 10%, transparent); }
.link-btn:disabled { opacity: 0.4; cursor: not-allowed; }

@media (max-width: 480px) {
  body { padding: 20px 12px; }
  .app { padding: 22px 18px 16px; border-radius: 18px; }
  .hint { display: none; }
  .app-footer { justify-content: flex-end; }
}
`;

  const js = `(function () {
  var state = {
    items: [
      { id: 1, text: "查看今日计划", done: true },
      { id: 2, text: "完成产品原型评审", done: false },
      { id: 3, text: "整理会议纪要", done: false }
    ],
    filter: "all",
    nextId: 4
  };

  var form = document.getElementById("todoForm");
  var input = document.getElementById("todoInput");
  var list = document.getElementById("todoList");
  var empty = document.getElementById("emptyState");
  var remaining = document.getElementById("remainingCount");
  var clearBtn = document.getElementById("clearDone");
  var filterButtons = document.querySelectorAll(".filter");

  function visibleItems() {
    if (state.filter === "active") return state.items.filter(function (item) { return !item.done; });
    if (state.filter === "done") return state.items.filter(function (item) { return item.done; });
    return state.items;
  }

  function toggle(id) {
    state.items.forEach(function (item) { if (item.id === id) item.done = !item.done; });
    render();
  }

  function removeItem(id) {
    state.items = state.items.filter(function (item) { return item.id !== id; });
    render();
  }

  function render() {
    list.innerHTML = "";
    var items = visibleItems();
    items.forEach(function (item) {
      var li = document.createElement("li");
      li.className = "todo-item" + (item.done ? " done" : "");

      var check = document.createElement("button");
      check.type = "button";
      check.className = "check";
      check.setAttribute("aria-label", item.done ? "标记为未完成" : "标记为已完成");
      check.textContent = item.done ? "✓" : "";
      check.addEventListener("click", function () { toggle(item.id); });

      var text = document.createElement("span");
      text.className = "todo-text";
      text.textContent = item.text;

      var remove = document.createElement("button");
      remove.type = "button";
      remove.className = "remove";
      remove.setAttribute("aria-label", "删除任务");
      remove.textContent = "×";
      remove.addEventListener("click", function () { removeItem(item.id); });

      li.appendChild(check);
      li.appendChild(text);
      li.appendChild(remove);
      list.appendChild(li);
    });

    empty.hidden = items.length !== 0;
    var left = state.items.filter(function (item) { return !item.done; }).length;
    remaining.textContent = String(left);
    clearBtn.disabled = left === state.items.length;
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var text = input.value.trim();
    if (!text) return;
    state.items.unshift({ id: state.nextId++, text: text.slice(0, 80), done: false });
    input.value = "";
    render();
    input.focus();
  });

  filterButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      state.filter = button.getAttribute("data-filter") || "all";
      filterButtons.forEach(function (b) { b.classList.toggle("active", b === button); });
      render();
    });
  });

  clearBtn.addEventListener("click", function () {
    state.items = state.items.filter(function (item) { return !item.done; });
    render();
  });

  render();
})();
`;

  return { "index.html": html, "styles.css": css, "app.js": js };
}
