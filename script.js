const roles = Array.from({ length: 18 }, (_, index) => ({
  id: `role-${index + 1}`,
  level: index % 5 === 0 ? 90 : 99,
  type: "role",
}));

const moons = Array.from({ length: 14 }, (_, index) => ({
  id: `moon-${index + 1}`,
  level: 99,
  type: "moon",
}));

let selectedRoles = roles.slice(0, 4);
let selectedMoons = moons.slice(0, 4);
let modalMode = "role";

const roleCards = document.querySelector("#roleCards");
const moonCards = document.querySelector("#moonCards");
const editModal = document.querySelector("#editModal");
const modalTitle = document.querySelector("#modalTitle");
const selectedHint = document.querySelector("#selectedHint");
const selectedSlots = document.querySelector("#selectedSlots");
const library = document.querySelector("#library");
const toast = document.querySelector("#toast");
const signatureBtn = document.querySelector("#signatureBtn");
const signatureModal = document.querySelector("#signatureModal");
const signatureInput = document.querySelector("#signatureInput");
const signatureCount = document.querySelector("#signatureCount");
const menuPopover = document.querySelector("#menuPopover");

function makeCard(item) {
  const card = document.createElement("div");
  card.className = `card ${item.type === "moon" ? "moon-card" : ""}`;
  card.dataset.id = item.id;

  const tag = document.createElement("span");
  tag.className = "tag";
  card.append(tag);

  if (item.type === "role") {
    card.style.filter = `hue-rotate(${Number(item.id.split("-")[1]) * 11}deg)`;
  } else {
    card.style.filter = `hue-rotate(${Number(item.id.split("-")[1]) * 18}deg)`;
  }

  return card;
}

function renderShowcase(container, items) {
  container.replaceChildren(...items.map(makeCard));
}

function activeList() {
  return modalMode === "role" ? selectedRoles : selectedMoons;
}

function allItems() {
  return modalMode === "role" ? roles : moons;
}

function setActiveList(items) {
  if (modalMode === "role") {
    selectedRoles = items;
  } else {
    selectedMoons = items;
  }
}

function renderModal() {
  const selected = activeList();
  selectedSlots.replaceChildren();

  for (let index = 0; index < 4; index += 1) {
    const slot = document.createElement("button");
    slot.type = "button";
    slot.className = "slot";

    if (selected[index]) {
      slot.classList.add("filled");
      slot.append(makeCard(selected[index]));
      slot.addEventListener("click", () => {
        setActiveList(selected.filter((_, selectedIndex) => selectedIndex !== index));
        renderModal();
      });
    } else {
      slot.textContent = "+";
    }

    selectedSlots.append(slot);
  }

  library.replaceChildren();
  allItems().forEach((item) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = selected.some((current) => current.id === item.id) ? "selected" : "";
    button.append(makeCard(item));
    button.addEventListener("click", () => {
      const current = activeList();
      if (current.some((entry) => entry.id === item.id)) {
        setActiveList(current.filter((entry) => entry.id !== item.id));
      } else if (current.length < 4) {
        setActiveList([...current, item]);
      } else {
        showToast("最多展示4个");
      }
      renderModal();
    });
    library.append(button);
  });
}

function openEdit(mode) {
  modalMode = mode;
  modalTitle.textContent = mode === "role" ? "角色展示" : "月灵收集";
  selectedHint.textContent = mode === "role" ? "请选择展示角色" : "请选择展示月灵";
  renderModal();
  editModal.showModal();
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 1500);
}

function copyText(text, label) {
  navigator.clipboard?.writeText(text).catch(() => undefined);
  showToast(`${label}已复制`);
}

document.querySelector("#roleEdit").addEventListener("click", () => openEdit("role"));
document.querySelector("#moonEdit").addEventListener("click", () => openEdit("moon"));

document.querySelector("#confirmModal").addEventListener("click", () => {
  renderShowcase(roleCards, selectedRoles);
  renderShowcase(moonCards, selectedMoons);
  showToast("展示已更新");
});

document.querySelector("#clearSelected").addEventListener("click", () => {
  setActiveList([]);
  renderModal();
});

signatureBtn.addEventListener("click", () => {
  signatureInput.value = signatureBtn.textContent;
  signatureCount.textContent = signatureInput.value.length;
  signatureModal.showModal();
});

signatureInput.addEventListener("input", () => {
  signatureCount.textContent = signatureInput.value.length;
});

document.querySelector("#saveSignature").addEventListener("click", () => {
  signatureBtn.textContent = signatureInput.value.trim() || "这个人很懒什么都没有写";
  showToast("签名已保存");
});

document.querySelector("#copyUid").addEventListener("click", () => copyText("0000000000", "UID"));
document.querySelector("#copyName").addEventListener("click", () => copyText("玩家名称七个字", "玩家名称"));
document.querySelector("#copyId").addEventListener("click", () => copyText("0000000000", "UID"));
document.querySelector("#report").addEventListener("click", () => showToast("举报入口已打开"));
document.querySelector("#avatarBtn").addEventListener("click", () => showToast("头像资料"));

document.querySelector("#openMenu").addEventListener("click", (event) => {
  const rect = event.currentTarget.getBoundingClientRect();
  menuPopover.style.position = "fixed";
  menuPopover.style.left = `${rect.left - 42}px`;
  menuPopover.style.top = `${rect.bottom + 8}px`;
  menuPopover.showModal();
});

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((item) => item.classList.remove("active"));
    tab.classList.add("active");
    showToast(tab.dataset.tab === "owned" ? "显示已拥有" : "显示全部");
  });
});

renderShowcase(roleCards, selectedRoles);
renderShowcase(moonCards, selectedMoons);
