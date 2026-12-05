// js/favorites.js
// Controls the Backlog Manager page (favorites.html)

import {
  getBacklog,
  updateBacklogStatus,
  removeFromBacklog
} from "./backlogstorage.mjs";

const backlogGrid = document.getElementById("backlog-grid");
const backlogStatus = document.getElementById("backlog-status");
const backlogCount = document.getElementById("backlog-count");

const STATUS_OPTIONS = ["Want to Play", "Playing", "Completed"];

// Update the backlog count shown in the header navigation
function updateCountDisplay() {
  if (backlogCount) {
    backlogCount.textContent = getBacklog().length;
  }
}

// Render all saved backlog cards on favorites.html
function renderBacklog() {
  const games = getBacklog();
  updateCountDisplay();
  backlogGrid.innerHTML = "";

  if (games.length === 0) {
    backlogStatus.textContent = "Your backlog is empty. Go to Discover to save games!";
    return;
  }

  backlogStatus.textContent = `Saved games in backlog: ${games.length}`;

  games.forEach((game) => {
    const card = document.createElement("article");
    card.className = "game-card";

    // Build status dropdown options and keep the current status selected
    const statusOptionsHtml = STATUS_OPTIONS.map((option) => {
      const isSelected = game.status === option ? "selected" : "";
      return `<option value="${option}" ${isSelected}>${option}</option>`;
    }).join("");

    const imageUrl =
      game.background_image || "https://via.placeholder.com/400x225?text=No+Image";

    card.innerHTML = `
      <img src="${imageUrl}" alt="${game.name}" loading="lazy" />
      <div class="card-body">
        <h2>${game.name}</h2>
        <p class="meta">⭐ ${game.rating} | 📅 ${game.released}</p>
        <label for="status-${game.id}" class="status-label">Status:</label>
        <select id="status-${game.id}" class="status-select">
          ${statusOptionsHtml}
        </select>
        <button type="button" class="remove-btn">Remove</button>
      </div>
    `;

    // Save status changes to localStorage immediately
    const statusSelect = card.querySelector(".status-select");
    statusSelect.addEventListener("change", () => {
      updateBacklogStatus(game.id, statusSelect.value);
    });

    // Remove the game from localStorage and re-render the grid
    const removeBtn = card.querySelector(".remove-btn");
    removeBtn.addEventListener("click", () => {
      removeFromBacklog(game.id);
      renderBacklog();
    });

    backlogGrid.appendChild(card);
  });
}

// Load saved backlog items when the page opens
renderBacklog();