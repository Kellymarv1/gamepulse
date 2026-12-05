// js/main.js
// Controls the Discover page (index.html): RAWG fetch, search/filter, detail modal, and comparison view

import { fetchGames, fetchGameDetails } from "./gameApi.mjs";
import { getBacklog, addToBacklog, isInBacklog } from "./backlogstorage.mjs";

// Grab DOM elements once so we can reuse them cleanly
const gamesGrid = document.getElementById("games-grid");
const statusMessage = document.getElementById("status-message");
const searchForm = document.getElementById("search-form");
const searchInput = document.getElementById("search-input");
const platformSelect = document.getElementById("platform-select");
const backlogCount = document.getElementById("backlog-count");

// Modal DOM elements
const gameModal = document.getElementById("game-modal");
const closeModalBtn = document.getElementById("close-modal-btn");
const modalImage = document.getElementById("modal-image");
const modalTitle = document.getElementById("modal-title");
const modalMeta = document.getElementById("modal-meta");
const modalGenres = document.getElementById("modal-genres");
const modalPlatforms = document.getElementById("modal-platforms");
const modalDescription = document.getElementById("modal-description");
const modalBacklogBtn = document.getElementById("modal-backlog-btn");
const modalRawgLink = document.getElementById("modal-rawg-link");

// Comparison DOM elements
const compareSection = document.getElementById("compare-section");
const compareCount = document.getElementById("compare-count");
const compareHint = document.getElementById("compare-hint");
const compareGrid = document.getElementById("compare-grid");
const clearCompareBtn = document.getElementById("clear-compare-btn");

let activeModalGame = null;
let currentGames = [];
let compareList = []; // Holds up to 2 selected games

// Refresh the backlog count shown in the top navigation bar
function updateBacklogCount() {
  if (backlogCount) {
    backlogCount.textContent = getBacklog().length;
  }
}

// Render the side-by-side comparison cards
function renderComparison() {
  compareCount.textContent = compareList.length;

  // Hide the comparison box completely when no games are selected
  if (compareList.length === 0) {
    compareSection.hidden = true;
    compareGrid.innerHTML = "";
    return;
  }

  compareSection.hidden = false;
  compareHint.textContent =
    compareList.length === 1
      ? "Select 1 more game to compare side by side."
      : "Comparing 2 games side by side:";

  compareGrid.innerHTML = compareList
    .map((game) => {
      const imageUrl =
        game.background_image || "https://via.placeholder.com/400x225?text=No+Image";
      const genres = (game.genres || []).map((g) => g.name).join(", ") || "N/A";
      const platforms =
        (game.platforms || [])
          .map((entry) => entry.platform?.name)
          .filter(Boolean)
          .slice(0, 4)
          .join(", ") || "N/A";

      return `
        <article class="compare-card">
          <img src="${imageUrl}" alt="${game.name}" />
          <h3>${game.name}</h3>
          <ul class="compare-specs">
            <li><strong>Rating:</strong> ⭐ ${game.rating || "N/A"} / 5</li>
            <li><strong>Released:</strong> 📅 ${game.released || "TBA"}</li>
            <li><strong>Playtime:</strong> ⏱️ ${typeof game.playtime === "number" && game.playtime > 0 ? `~${game.playtime} hrs` : "N/A"}</li>
            <li><strong>Genres:</strong> ${genres}</li>
            <li><strong>Platforms:</strong> ${platforms}</li>
          </ul>
          <button type="button" class="remove-compare-btn" data-id="${game.id}">
            Remove from Compare
          </button>
        </article>
      `;
    })
    .join("");

  // Allow removing a single game from the comparison panel
  compareGrid.querySelectorAll(".remove-compare-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idToRemove = Number(btn.dataset.id);
      compareList = compareList.filter((item) => item.id !== idToRemove);
      renderComparison();
      renderGames(currentGames);
    });
  });
}

// Toggle a game in or out of compareList (maximum 2 games)
function toggleCompareGame(game) {
  const alreadySelected = compareList.some((item) => item.id === game.id);

  if (alreadySelected) {
    compareList = compareList.filter((item) => item.id !== game.id);
  } else {
    if (compareList.length >= 2) {
      // Replace the oldest selection if 2 games are already selected
      compareList.shift();
    }
    compareList.push(game);
  }

  renderComparison();
  renderGames(currentGames);

  // Smoothly scroll up so the user sees the comparison panel update
  if (compareList.length > 0) {
    compareSection.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
}

// Clear all games from comparison
clearCompareBtn.addEventListener("click", () => {
  compareList = [];
  renderComparison();
  renderGames(currentGames);
});

// Mark a card's backlog button as saved when added from the modal
function syncCardBacklogButton(gameId) {
  const cardBtn = gamesGrid.querySelector(`.save-btn[data-id="${gameId}"]`);
  if (cardBtn) {
    cardBtn.textContent = "✓ Saved";
    cardBtn.disabled = true;
  }
}

// Open the modal and load full game details from RAWG
async function openGameDetails(gameId) {
  activeModalGame = null;
  modalTitle.textContent = "Loading game details...";
  modalMeta.textContent = "";
  modalGenres.textContent = "";
  modalPlatforms.textContent = "";
  modalDescription.textContent = "Fetching description from RAWG...";
  modalBacklogBtn.disabled = true;
  modalBacklogBtn.textContent = "+ Backlog";
  modalRawgLink.href = `https://rawg.io/games/${gameId}`;

  if (typeof gameModal.showModal === "function") {
    gameModal.showModal();
  }

  try {
    const details = await fetchGameDetails(gameId);
    activeModalGame = details;

    modalTitle.textContent = details.name;
    modalImage.src =
      details.background_image || "https://via.placeholder.com/600x300?text=No+Image";
    modalImage.alt = details.name;

    const ratingText = details.rating ? `⭐ ${details.rating} / 5` : "⭐ N/A";
    const releaseText = details.released ? `📅 ${details.released}` : "📅 TBA";
    const playtimeText = typeof details.playtime === "number" && details.playtime > 0 ? `⏱️ ~${details.playtime} hrs` : "";
    modalMeta.textContent = [ratingText, releaseText, playtimeText].filter(Boolean).join("  |  ");

    const genres = (details.genres || []).map((g) => g.name).join(", ");
    modalGenres.textContent = genres ? `Genres: ${genres}` : "Genres: Not listed";

    const platforms = (details.platforms || [])
      .map((entry) => entry.platform?.name)
      .filter(Boolean)
      .join(", ");
    modalPlatforms.textContent = platforms ? `Platforms: ${platforms}` : "Platforms: Not listed";

    modalDescription.textContent =
      details.description_raw || "No description available for this title.";

    const alreadySaved = isInBacklog(details.id);
    modalBacklogBtn.disabled = alreadySaved;
    modalBacklogBtn.textContent = alreadySaved ? "✓ Saved" : "+ Backlog";
  } catch (error) {
    modalTitle.textContent = "Could not load details";
    modalDescription.textContent = "There was a problem loading game details from RAWG.";
  }
}

// Save the active modal game to localStorage
modalBacklogBtn.addEventListener("click", () => {
  if (!activeModalGame) return;
  addToBacklog(activeModalGame);
  modalBacklogBtn.textContent = "✓ Saved";
  modalBacklogBtn.disabled = true;
  syncCardBacklogButton(activeModalGame.id);
  updateBacklogCount();
});

// Close modal via the close button or clicking outside the dialog box
closeModalBtn.addEventListener("click", () => {
  gameModal.close();
});

gameModal.addEventListener("click", (event) => {
  if (event.target === gameModal) {
    gameModal.close();
  }
});

// Render game cards into #games-grid
function renderGames(games) {
  currentGames = games;
  gamesGrid.innerHTML = "";

  if (games.length === 0) {
    statusMessage.textContent = "No games matched your search or platform filter.";
    return;
  }

  statusMessage.textContent = `Showing ${games.length} games`;

  games.forEach((game) => {
    const alreadySaved = isInBacklog(game.id);
    const isCompared = compareList.some((item) => item.id === game.id);
    const card = document.createElement("article");
    card.className = "game-card";

    const imageUrl =
      game.background_image || "https://via.placeholder.com/400x225?text=No+Image";

    card.innerHTML = `
      <img src="${imageUrl}" alt="${game.name}" loading="lazy" class="card-trigger" />
      <div class="card-body">
        <h2 class="card-trigger">${game.name}</h2>
        <p class="meta">⭐ ${game.rating || "N/A"} | 📅 ${game.released || "TBA"}</p>
        <div class="card-actions">
          <button type="button" class="details-btn">Details</button>
          <button type="button" class="compare-btn ${isCompared ? "active-compare" : ""}">
            ${isCompared ? "✓ Comparing" : "Compare"}
          </button>
        </div>
        <button
          type="button"
          class="save-btn"
          data-id="${game.id}"
          ${alreadySaved ? "disabled" : ""}
        >
          ${alreadySaved ? "✓ Saved in Backlog" : "+ Add to Backlog"}
        </button>
      </div>
    `;

    // Open modal when clicking the image, title, or Details button
    card.querySelectorAll(".card-trigger, .details-btn").forEach((trigger) => {
      trigger.addEventListener("click", () => {
        openGameDetails(game.id);
      });
    });

    // Toggle game in the side-by-side comparison view
    const compareBtn = card.querySelector(".compare-btn");
    compareBtn.addEventListener("click", () => {
      toggleCompareGame(game);
    });

    // Save clicked game to localStorage and update button + counter
    const saveBtn = card.querySelector(".save-btn");
    saveBtn.addEventListener("click", () => {
      addToBacklog(game);
      saveBtn.textContent = "✓ Saved in Backlog";
      saveBtn.disabled = true;
      updateBacklogCount();
    });

    gamesGrid.appendChild(card);
  });
}

// Fetch games from RAWG using current search and platform values
async function loadGames() {
  statusMessage.textContent = "Loading games from RAWG...";
  gamesGrid.innerHTML = "";

  try {
    const games = await fetchGames({
      search: searchInput.value,
      platform: platformSelect.value
    });
    renderGames(games);
  } catch (error) {
    statusMessage.textContent =
      "Unable to load games right now. Please check your API key and internet connection.";
  }
}

// Handle search form submission
searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  loadGames();
});

// Reload top games when the search input is cleared
searchInput.addEventListener("input", () => {
  if (searchInput.value.trim() === "") {
    loadGames();
  }
});

// Reload games when the platform filter changes
platformSelect.addEventListener("change", () => {
  loadGames();
});

// Run initial setup when the page loads
updateBacklogCount();
loadGames();