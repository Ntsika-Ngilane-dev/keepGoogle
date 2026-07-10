const STORAGE_KEY = "keep-clone-notes-v1";

const noteForm = document.getElementById("note-form");
const noteTitle = document.getElementById("note-title");
const noteContent = document.getElementById("note-content");
const noteColor = document.getElementById("note-color");
const notesContainer = document.getElementById("notes-container");
const archiveContainer = document.getElementById("archive-container");
const noteCount = document.getElementById("note-count");
const aiSuggestBtn = document.getElementById("ai-suggest-btn");
const aiStatus = document.getElementById("ai-status");
const insightSummary = document.getElementById("insight-summary");
const promptPills = document.getElementById("prompt-pills");
const modal = document.getElementById("note-modal");
const modalTitle = document.getElementById("modal-title");
const modalBody = document.getElementById("modal-body");
const modalClose = document.getElementById("modal-close");

let notes = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");

const suggestionTemplates = [
  {
    title: "AI spark: launch idea",
    body: "Draft the first version of your concept and note the one thing that makes it stand out.",
  },
  {
    title: "Quick follow-up",
    body: "List 3 tiny actions that move this task forward before lunch.",
  },
  {
    title: "Weekly win",
    body: "Capture one accomplishment and one thing you want to improve next week.",
  },
  {
    title: "Brain dump",
    body: "Write every random thought down, then circle the next best step.",
  },
  {
    title: "Focus sprint",
    body: "Name the single obstacle you want to solve today and pick one tiny first move.",
  },
  {
    title: "Momentum plan",
    body: "Map the next milestone, the upside, and the first risky assumption you should test.",
  },
];

const aiPresets = [
  {
    id: "launch",
    label: "Launch plan",
    title: "Launch plan",
    content: "Outline the first milestone, the audience, and the central proof point that will make this idea feel real.",
    color: "#FFE082",
  },
  {
    id: "focus",
    label: "Focus sprint",
    title: "Focus sprint",
    content: "Choose one priority, define a 20-minute timer, and note the tiny win you want to earn today.",
    color: "#DCEBFF",
  },
  {
    id: "brainstorm",
    label: "Brainstorm",
    title: "Brainstorm",
    content: "List 5 rough ideas, then circle the one with the most energy and the least friction.",
    color: "#F8D7FF",
  },
];

function saveNotes() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDate(timestamp) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(timestamp));
}

function formatBodyText(text) {
  return escapeHtml(text).replace(/\n/g, "<br>");
}

function classifyNote(title, content) {
  const combined = `${title} ${content}`.toLowerCase();
  const tagMap = {
    launch: "Launch",
    project: "Project",
    study: "Study",
    meeting: "Meeting",
    idea: "Idea",
    travel: "Travel",
    health: "Health",
    design: "Design",
    code: "Code",
    budget: "Budget",
    focus: "Focus",
    habit: "Habit",
    research: "Research",
  };

  const tags = Object.entries(tagMap)
    .filter(([keyword]) => combined.includes(keyword))
    .map(([, label]) => label)
    .slice(0, 3);

  const priority = /urgent|deadline|today|launch|critical|must|immediately/.test(combined)
    ? "High"
    : /plan|project|study|meeting|goal|review/.test(combined)
      ? "Medium"
      : "Low";

  return { tags, priority };
}

function setStatus(message) {
  aiStatus.textContent = message;
}

function createNoteCard(note) {
  const card = document.createElement("article");
  card.className = "note-card";
  card.style.background = note.color || "#FFE082";

  const tagsMarkup = note.tags?.length
    ? `<div class="note-tags">${note.tags.map((tag) => `<span class="tag-pill">${escapeHtml(tag)}</span>`).join("")}</div>`
    : "";

  const actions = `
    <div class="note-actions">
      <button class="icon-btn" type="button" data-action="view" data-id="${note.id}" data-tooltip="Preview note">👁</button>
      <button class="icon-btn" type="button" data-action="toggle-archive" data-id="${note.id}" data-tooltip="${note.archived ? "Restore note" : "Archive note"}">${note.archived ? "↺" : "🗄"}</button>
      <button class="icon-btn" type="button" data-action="delete" data-id="${note.id}" data-tooltip="Delete note">🗑</button>
    </div>
  `;

  card.innerHTML = `
    <div>
      <h3>${escapeHtml(note.title)}</h3>
      <p class="note-body">${formatBodyText(note.content)}</p>
      ${tagsMarkup}
    </div>
    <div>
      <div class="note-meta">
        <span>${formatDate(note.createdAt)}</span>
        <span class="priority-pill ${note.priority?.toLowerCase() || "low"}">${escapeHtml(note.priority || "Low")}</span>
      </div>
      ${actions}
    </div>
  `;

  return card;
}

function renderInsights() {
  const activeNotes = notes.filter((note) => !note.archived);
  const archivedNotes = notes.filter((note) => note.archived);
  const highPriority = notes.filter((note) => note.priority === "High").length;

  if (activeNotes.length === 0) {
    insightSummary.textContent = "Your board is clear. Start with a smart prompt and create your first idea.";
  } else if (highPriority > 0) {
    insightSummary.textContent = `${highPriority} high-priority note${highPriority > 1 ? "s" : ""} need attention. Turn one into a checklist or a crisp next step.`;
  } else {
    insightSummary.textContent = `You have ${activeNotes.length} active ideas and ${archivedNotes.length} archived. A quick follow-up prompt can keep the momentum going.`;
  }

  const promptBank = [
    "Turn one idea into a mini action plan",
    "Rewrite this note into a sharper version",
    "Summarize the most important takeaway",
    "Create a next-step checklist for this topic",
  ];

  promptPills.innerHTML = promptBank
    .slice(0, 4)
    .map((prompt) => `<span class="prompt-pill">${escapeHtml(prompt)}</span>`)
    .join("");
}

function renderNotes() {
  const activeNotes = notes.filter((note) => !note.archived);
  const archivedNotes = notes.filter((note) => note.archived);

  notesContainer.innerHTML = "";
  archiveContainer.innerHTML = "";

  if (activeNotes.length === 0) {
    notesContainer.innerHTML = '<div class="empty-state">No active notes yet. Add one and watch it appear here.</div>';
  } else {
    activeNotes.forEach((note) => notesContainer.appendChild(createNoteCard(note)));
  }

  if (archivedNotes.length === 0) {
    archiveContainer.innerHTML = '<div class="empty-state">Nothing archived yet. Your finished ideas will land here.</div>';
  } else {
    archivedNotes.forEach((note) => archiveContainer.appendChild(createNoteCard(note)));
  }

  noteCount.textContent = `${activeNotes.length} active • ${archivedNotes.length} archived`;
  renderInsights();
}

function openModal(note) {
  modalTitle.textContent = note.title;
  modalBody.innerHTML = `
    <div>${formatBodyText(note.content)}</div>
    <div class="note-tags" style="margin-top: 12px;">
      <span class="tag-pill">${escapeHtml(note.priority || "Low")}</span>
      ${note.tags?.map((tag) => `<span class="tag-pill">${escapeHtml(tag)}</span>`).join("") || ""}
    </div>
  `;
  modal.classList.remove("hidden");
}

function closeModal() {
  modal.classList.add("hidden");
}

function addNote(title, content, color) {
  const { tags, priority } = classifyNote(title, content);
  notes.unshift({
    id: crypto.randomUUID(),
    title,
    content,
    color,
    archived: false,
    createdAt: new Date().toISOString(),
    tags,
    priority,
  });
  saveNotes();
  renderNotes();
}

function deleteNote(id) {
  notes = notes.filter((note) => note.id !== id);
  saveNotes();
  renderNotes();
}

function toggleArchive(id) {
  notes = notes.map((note) => (note.id === id ? { ...note, archived: !note.archived } : note));
  saveNotes();
  renderNotes();
}

function applyPreset(presetId) {
  const preset = aiPresets.find((item) => item.id === presetId);
  if (!preset) return;

  noteTitle.value = preset.title;
  noteContent.value = preset.content;
  noteColor.value = preset.color;
  noteTitle.focus();
  setStatus(`Applied ${preset.label}. Shape it into your own idea.`);
}

function turnIntoChecklist() {
  const content = noteContent.value.trim();
  if (!content) {
    setStatus("Add a few thoughts first so the checklist can be generated.");
    return;
  }

  const lines = content
    .split(/\n|[.;]+/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 5);

  noteContent.value = lines.map((item) => `- [ ] ${item}`).join("\n");
  if (!noteTitle.value.trim()) {
    noteTitle.value = "Action checklist";
  }
  setStatus("Checklist mode enabled. Your note is now a focused action list.");
}

function buildNextStep() {
  const content = noteContent.value.trim();
  if (!content) {
    setStatus("Add a note first so a strong next step can be suggested.");
    return;
  }

  const lower = content.toLowerCase();
  let nextStep = "Set a 15-minute milestone and start with the smallest visible win.";

  if (lower.includes("project")) nextStep = "Break this into one deliverable and define the first milestone.";
  if (lower.includes("study")) nextStep = "Schedule one focused review session and pick the first topic.";
  if (lower.includes("launch")) nextStep = "Draft the first user-facing message and confirm the expected result.";
  if (lower.includes("meeting")) nextStep = "Write the key decision and the follow-up owner before the day ends.";

  noteContent.value = `${content}\n\nNext step: ${nextStep}`;
  setStatus("Next-step plan generated.");
}

function rewriteNote() {
  const content = noteContent.value.trim();
  if (!content) {
    setStatus("Enter a rough idea first so it can be sharpened.");
    return;
  }

  const polished = content.replace(/\s+/g, " ").trim();
  noteContent.value = `Refined idea:\n${polished}`;
  setStatus("The note has been polished into a clearer summary.");
}

noteForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = noteTitle.value.trim();
  const content = noteContent.value.trim();

  if (!title || !content) {
    return;
  }

  addNote(title, content, noteColor.value);
  noteForm.reset();
  noteColor.value = "#FFE082";
  noteTitle.focus();
  setStatus("Note saved. Your AI workspace just got a little smarter.");
});

aiSuggestBtn.addEventListener("click", () => {
  const suggestion = suggestionTemplates[Math.floor(Math.random() * suggestionTemplates.length)];
  noteTitle.value = suggestion.title;
  noteContent.value = suggestion.body;
  noteColor.value = ["#FFE082", "#D8F3DC", "#DCEBFF", "#F8D7FF"][Math.floor(Math.random() * 4)];
  noteTitle.focus();
  setStatus("Fresh prompt loaded. Start typing and let the idea take shape.");
});

document.querySelectorAll("[data-ai-action]").forEach((button) => {
  button.addEventListener("click", () => {
    const action = button.dataset.aiAction;
    if (action === "launch" || action === "focus" || action === "brainstorm") {
      applyPreset(action);
      return;
    }

    if (action === "checklist") {
      turnIntoChecklist();
      return;
    }

    if (action === "next-step") {
      buildNextStep();
      return;
    }

    if (action === "rewrite") {
      rewriteNote();
    }
  });
});

notesContainer.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const { action, id } = button.dataset;
  const note = notes.find((item) => item.id === id);

  if (!note) return;

  if (action === "view") openModal(note);
  if (action === "delete") deleteNote(id);
  if (action === "toggle-archive") toggleArchive(id);
});

archiveContainer.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const { action, id } = button.dataset;
  const note = notes.find((item) => item.id === id);

  if (!note) return;

  if (action === "view") openModal(note);
  if (action === "delete") deleteNote(id);
  if (action === "toggle-archive") toggleArchive(id);
});

modalClose.addEventListener("click", closeModal);
modal.addEventListener("click", (event) => {
  if (event.target === modal) closeModal();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeModal();
});

renderNotes();
