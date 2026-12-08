// js/main.js
// Controls the Discover page (index.html): RAWG & FreeToGame fetch, search/filter, detail modal, and comparison view

import { fetchGames, fetchGameDetails, fetchFreeToGameList } from "./gameApi.mjs";
import { getBacklog, addToBacklog, isInBacklog } from "./backlogstorage.mjs";

// Grab DOM elements once so we can reuse them cleanly
const gamesGrid = document.getElementById("games-grid");
const statusMessage = document.getElementById("status-message");
const searchForm = document.getElementById("search-form");
const searchInput = document.getElementById("search-input");
const platformSelect = document.getElementById("platform-select");
const apiSourceSelect = document.getElementById("api-source-select");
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

// Normalize FreeToGame records so they match the card, modal, comparison, and backlog structure
function normalizeFreeToGame(game) {
  const platformNames = (game.platform || "")
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean)
    .map((name) => ({ platform: { name } }));

  return {
    id: `ftg-${game.id}`,
    name: game.title || "Untitled Game",
    background_image:
      game.thumbnail || "https://via.placeholder.com/400x225?text=No+Image",
    rating: "N/A",
    released: game.release_date || "TBA",
    playtime: 0,
    genres: game.genre ? [{ name: game.genre }] : [],
    platforms: platformNames,
    description_raw:
      game.short_description || "No description available for this FreeToGame title.",
    externalUrl: game.game_url || "https://www.freetogame.com/",
    source: "freetogame"
  };
}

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
      const idToRemove = btn.dataset.id;
      compareList = compareList.filter((item) => String(item.id) !== idToRemove);
      renderComparison();
      renderGames(currentGames);
    });
  });
}

// Toggle a game in or out of compareList (maximum 2 games)
function toggleCompareGame(game) {
  const alreadySelected = compareList.some((item) => String(item.id) === String(game.id));

  if (alreadySelected) {
    compareList = compareList.filter((item) => String(item.id) !== String(game.id));
  } else {
    if (compareList.length >= 2) {
      compareList.shift();
    }
    compareList.push(game);
  }

  renderComparison();
  renderGames(currentGames);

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

// Populate modal fields from a normalized or RAWG game object
function populateModal(details, fallbackUrl) {
  activeModalGame = details;

  modalTitle.textContent = details.name;
  modalImage.src =
    details.background_image || "https://via.placeholder.com/600x300?text=No+Image";
  modalImage.alt = details.name;

  const ratingText =
    details.rating && details.rating !== "N/A" ? `⭐ ${details.rating} / 5` : "⭐ N/A";
  const releaseText = details.released ? `📅 ${details.released}` : "📅 TBA";
  const playtimeText =
    typeof details.playtime === "number" && details.playtime > 0
      ? `⏱️ ~${details.playtime} hrs`
      : "";
  modalMeta.textContent = [ratingText, releaseText, playtimeText]
    .filter(Boolean)
    .join("  |  ");

  const genres = (details.genres || []).map((g) => g.name).join(", ");
  modalGenres.textContent = genres ? `Genres: ${genres}` : "Genres: Not listed";

  const platforms = (details.platforms || [])
    .map((entry) => entry.platform?.name)
    .filter(Boolean)
    .join(", ");
  modalPlatforms.textContent = platforms ? `Platforms: ${platforms}` : "Platforms: Not listed";

  modalDescription.textContent =
    details.description_raw || "No description available for this title.";

  if (modalRawgLink) {
    modalRawgLink.href = details.externalUrl || fallbackUrl;
  }

  const alreadySaved = isInBacklog(details.id);
  modalBacklogBtn.disabled = alreadySaved;
  modalBacklogBtn.textContent = alreadySaved ? "✓ Saved" : "+ Backlog";
}

// Open the modal and load game details
async function openGameDetails(game) {
  const gameId = typeof game === "object" ? game.id : game;
  const cachedGame = typeof game === "object" ? game : null;
  const fallbackUrl =
    cachedGame?.externalUrl || `https://rawg.io/games/${gameId}`;

  activeModalGame = null;
  modalTitle.textContent = "Loading game details...";
  modalMeta.textContent = "";
  modalGenres.textContent = "";
  modalPlatforms.textContent = "";
  modalDescription.textContent = "Fetching game details...";
  modalBacklogBtn.disabled = true;
  modalBacklogBtn.textContent = "+ Backlog";
  if (modalRawgLink) {
    modalRawgLink.href = fallbackUrl;
  }

  if (typeof gameModal.showModal === "function") {
    gameModal.showModal();
  }

  // FreeToGame items already carry summary fields; display them directly
  if (cachedGame && cachedGame.source === "freetogame") {
    populateModal(cachedGame, fallbackUrl);
    return;
  }

  try {
    const details = await fetchGameDetails(gameId);
    populateModal(details, fallbackUrl);
  } catch (error) {
    if (cachedGame) {
      populateModal(cachedGame, fallbackUrl);
    } else {
      modalTitle.textContent = "Could not load details";
      modalDescription.textContent = "There was a problem loading game details from RAWG.";
    }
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
    const isCompared = compareList.some((item) => String(item.id) === String(game.id));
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
        openGameDetails(game);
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

// Fetch games from RAWG or FreeToGame using current controls
async function loadGames() {
  const selectedSource = apiSourceSelect ? apiSourceSelect.value : "rawg";
  const query = searchInput.value.trim().toLowerCase();
  const selectedPlatform = platformSelect.value.trim().toLowerCase();

  if (selectedSource === "freetogame") {
    statusMessage.textContent = "Loading free-to-play games from FreeToGame...";
    gamesGrid.innerHTML = "";

    try {
      const rawGames = await fetchFreeToGameList();
      let normalized = (rawGames || []).map(normalizeFreeToGame);

      if (query !== "") {
        normalized = normalized.filter(
          (item) =>
            item.name.toLowerCase().includes(query) ||
            item.genres.some((g) => g.name.toLowerCase().includes(query))
        );
      }

      if (selectedPlatform !== "") {
        normalized = normalized.filter((item) =>
          item.platforms.some((p) => p.platform.name.toLowerCase().includes(selectedPlatform))
        );
      }

      renderGames(normalized.slice(0, 12));
    } catch (error) {
      statusMessage.textContent =
        "Unable to load FreeToGame titles right now. Please try again.";
    }
    return;
  }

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

// Reload games when the search input is cleared
searchInput.addEventListener("input", () => {
  if (searchInput.value.trim() === "") {
    loadGames();
  }
});

// Reload games when the platform or API source changes
platformSelect.addEventListener("change", () => {
  loadGames();
});

if (apiSourceSelect) {
  apiSourceSelect.addEventListener("change", () => {
    loadGames();
  });
}

// Run initial setup when the page loads
updateBacklogCount();
loadGames();