const desktop = document.getElementById("desktop");
const mainWindow = document.getElementById("main-window");
const openProfiles = new Map();
let topWindowIndex = 10;

function bringToFront(windowElement) {
	topWindowIndex += 1;
	windowElement.style.zIndex = String(topWindowIndex);
}

function makeDraggable(windowElement, handle) {
	handle.addEventListener("pointerdown", (event) => {
		if (event.button !== 0 || event.target.closest("button")) {
			return;
		}

		bringToFront(windowElement);
		const bounds = windowElement.getBoundingClientRect();
		const offsetX = event.clientX - bounds.left;
		const offsetY = event.clientY - bounds.top;

		windowElement.style.left = `${bounds.left}px`;
		windowElement.style.top = `${bounds.top}px`;
		windowElement.style.right = "auto";
		windowElement.style.bottom = "auto";
		windowElement.style.transform = "none";
		handle.setPointerCapture(event.pointerId);

		const moveWindow = (moveEvent) => {
			const isTooWide = windowElement.offsetWidth > window.innerWidth;
			const isTooTall = windowElement.offsetHeight > window.innerHeight;
			const minLeft = isTooWide ? 120 - windowElement.offsetWidth : 0;
			const maxLeft = isTooWide ? window.innerWidth - 120 : Math.max(0, window.innerWidth - windowElement.offsetWidth);
			const minTop = isTooTall ? window.innerHeight - windowElement.offsetHeight : 0;
			const maxTop = isTooTall ? window.innerHeight - handle.offsetHeight : Math.max(0, window.innerHeight - windowElement.offsetHeight);
			const left = Math.min(Math.max(minLeft, moveEvent.clientX - offsetX), maxLeft);
			const top = Math.min(Math.max(minTop, moveEvent.clientY - offsetY), maxTop);
			windowElement.style.left = `${left}px`;
			windowElement.style.top = `${top}px`;
		};

		const stopDragging = () => {
			handle.removeEventListener("pointermove", moveWindow);
			handle.removeEventListener("pointerup", stopDragging);
			handle.removeEventListener("pointercancel", stopDragging);
		};

		handle.addEventListener("pointermove", moveWindow);
		handle.addEventListener("pointerup", stopDragging, { once: true });
		handle.addEventListener("pointercancel", stopDragging, { once: true });
	});
}

function makeResizable(windowElement, handle) {
	const style = getComputedStyle(windowElement);
	const minimumWidth = parseFloat(style.minWidth);
	const minimumHeight = parseFloat(style.minHeight);

	function setSize(width, height) {
		windowElement.style.width = `${Math.max(minimumWidth, width)}px`;
		windowElement.style.height = `${Math.max(minimumHeight, height)}px`;
	}

	handle.addEventListener("pointerdown", (event) => {
		if (event.button !== 0) {
			return;
		}

		event.preventDefault();
		bringToFront(windowElement);
		const bounds = windowElement.getBoundingClientRect();
		windowElement.style.left = `${bounds.left}px`;
		windowElement.style.top = `${bounds.top}px`;
		windowElement.style.right = "auto";
		windowElement.style.bottom = "auto";
		windowElement.style.transform = "none";
		const startX = event.clientX;
		const startY = event.clientY;
		handle.focus();
		handle.setPointerCapture(event.pointerId);

		const resizeWindow = (moveEvent) => {
			setSize(bounds.width + moveEvent.clientX - startX, bounds.height + moveEvent.clientY - startY);
		};

		const stopResizing = () => {
			handle.removeEventListener("pointermove", resizeWindow);
			handle.removeEventListener("pointerup", stopResizing);
			handle.removeEventListener("pointercancel", stopResizing);
		};

		handle.addEventListener("pointermove", resizeWindow);
		handle.addEventListener("pointerup", stopResizing, { once: true });
		handle.addEventListener("pointercancel", stopResizing, { once: true });
	});

	handle.addEventListener("keydown", (event) => {
			const adjustments = {
			ArrowRight: [ 40, 0 ],
			ArrowLeft: [ -40, 0 ],
			ArrowDown: [ 0, 40 ],
			ArrowUp: [ 0, -40 ]
		};
		const adjustment = adjustments[event.key];

		if (!adjustment) {
			return;
		}

		event.preventDefault();
		const bounds = windowElement.getBoundingClientRect();
		setSize(bounds.width + adjustment[0], bounds.height + adjustment[1]);
	});
}

document.querySelectorAll("[data-tab-target]").forEach((tab) => {
	tab.addEventListener("click", () => {
		document.querySelectorAll("[data-tab-target]").forEach((item) => {
			const isActive = item === tab;
			item.classList.toggle("active-tab", isActive);
			item.setAttribute("aria-selected", String(isActive));
		});

		document.querySelectorAll("[data-tab-panel]").forEach((panel) => {
			panel.hidden = panel.id !== tab.dataset.tabTarget;
		});
	});
});

function openProfile(memberButton) {
	const memberName = memberButton.dataset.member;
	const profilePath = memberButton.dataset.profile;
	const existingWindow = openProfiles.get(memberName);

	if (existingWindow) {
		bringToFront(existingWindow);
		return;
	}

	const profileWindow = document.createElement("section");
	profileWindow.className = "derma-window profile-window";
	profileWindow.setAttribute("aria-label", `Профиль ${memberName}`);

	const titlebar = document.createElement("header");
	titlebar.className = "window-titlebar";
	titlebar.dataset.dragHandle = "";

	const title = document.createElement("h2");
	title.className = "window-title";
	title.textContent = memberName;

	const controls = document.createElement("div");
	controls.className = "window-controls";
	for (const [label, symbol] of [["Свернуть", "−"], ["Развернуть", "□"]]) {
		const inactiveControl = document.createElement("button");
		inactiveControl.className = "window-control inactive-control";
		inactiveControl.type = "button";
		inactiveControl.setAttribute("aria-label", label);
		inactiveControl.disabled = true;
		inactiveControl.textContent = symbol;
		controls.append(inactiveControl);
	}

	const closeButton = document.createElement("button");
	closeButton.className = "window-control close-control";
	closeButton.type = "button";
	closeButton.setAttribute("aria-label", `Закрыть профиль ${memberName}`);
	closeButton.textContent = "×";
	controls.append(closeButton);
	titlebar.append(title, controls);

	const content = document.createElement("div");
	content.className = "profile-content";

	const resizeHandle = document.createElement("button");
	resizeHandle.className = "window-resize-handle";
	resizeHandle.type = "button";
	resizeHandle.setAttribute("aria-label", `Изменить размер окна профиля ${memberName}`);
	resizeHandle.setAttribute("aria-keyshortcuts", "ArrowUp ArrowDown ArrowLeft ArrowRight");
	resizeHandle.title = "Тянуть для изменения размера; стрелки уменьшают или увеличивают";

	if (profilePath) {
		const frame = document.createElement("iframe");
		frame.src = profilePath;
		frame.title = `Профиль ${memberName}`;
		content.append(frame);
		frame.addEventListener("focus", () => bringToFront(profileWindow));
	} else {
		const unavailable = document.createElement("p");
		unavailable.className = "profile-unavailable";
		unavailable.textContent = "Профиль пока не добавлен.";
		content.append(unavailable);
	}

	profileWindow.append(titlebar, content, resizeHandle);
	desktop.append(profileWindow);

	const mainBounds = mainWindow.getBoundingClientRect();
	const offset = openProfiles.size * 44;
	const left = Math.min(mainBounds.left + 38, window.innerWidth - profileWindow.offsetWidth - 8);
	const top = Math.min(mainBounds.top + 160 + offset, window.innerHeight - profileWindow.offsetHeight - 8);
	profileWindow.style.left = `${Math.max(8, left)}px`;
	profileWindow.style.top = `${Math.max(8, top)}px`;

	openProfiles.set(memberName, profileWindow);
	makeDraggable(profileWindow, titlebar);
	makeResizable(profileWindow, resizeHandle);
	closeButton.addEventListener("click", () => {
		profileWindow.remove();
		openProfiles.delete(memberName);
	});
	profileWindow.addEventListener("pointerdown", () => bringToFront(profileWindow));
	bringToFront(profileWindow);
}

document.querySelectorAll(".member-button").forEach((button) => {
	button.addEventListener("click", () => openProfile(button));
	button.addEventListener("keydown", (event) => {
		if (event.key === "Enter" || event.key === " ") {
			event.preventDefault();
			openProfile(button);
		}
	});
});

makeDraggable(mainWindow, mainWindow.querySelector("[data-drag-handle]"));
mainWindow.addEventListener("pointerdown", () => bringToFront(mainWindow));

document.getElementById("close-main").addEventListener("click", () => {
	desktop.hidden = true;
	document.getElementById("closed-screen").hidden = false;
});

document.getElementById("reload-page").addEventListener("click", () => {
	window.location.reload();
});

const SQUAD_DISCORD_IDS = {
	riquma: "1371129202098700364",
	venykA_: "1448465966173388943",
	Lozka_Dani: "964802122644353085",
	skest357: "1011409931984977981",
	flickich_: "889075557583695892",
};

const WORKER_BASE = "https://discordavatar.p1skatryas1337" + ".workers.dev/avatar/";

function loadDiscordAvatars() {
	document.querySelectorAll(".member-button").forEach((button) => {
		const img = button.querySelector(".member-avatar");
		if (!img) return;

		const memberName = (button.dataset.member || button.textContent).trim();
		const userId = SQUAD_DISCORD_IDS[memberName] || button.dataset.discordId;

		if (!userId || userId === "000000000000000000") return;

		img.onerror = () => {
			img.onerror = null; // 404
		};
		img.src = `${WORKER_BASE}${userId}`;
	});

	document.querySelectorAll("[data-discord-id]").forEach((item) => {
		const userId = item.dataset.discordId;
		const img = item.matches("img") ? item : item.querySelector("img");
		if (!userId || userId === "000000000000000000" || !img) return;

		const fallbackSrc = img.src;
		img.onerror = () => {
			img.src = fallbackSrc;
		};
		img.src = `${WORKER_BASE}${userId}`;
	});
}

loadDiscordAvatars();
