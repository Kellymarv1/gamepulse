// Starter script for GamePulse to verify module loading
console.log("GamePulse starter ready.");

import { fetchGames } from "./gameApi.mjs";
import { getBacklog, addToBacklog, isInBacklog } from "./backlogstorage.mjs";

const gamesGrid = document.getElementById("games-grid");
const statusMessage = document.getElementById("status-message");
const searchForm = document.getElementById("search-form");
const searchInput = document.getElementById("search-input");
const platformSelect = document.getElementById("platform-select");
const backlogCount = document.getElementById("backlog-count");

// Update the backlog counter badge in the navbar
function updateBacklogCount() {
 if (backlogCount) {
   backlogCount.textContent = getBacklog().length;
 }
}

// Render an array of game objects into the grid
function renderGames(games) {
 gamesGrid.innerHTML = "";

 if (games.length === 0) {
   statusMessage.textContent = "No games found. Try another search or platform.";
   return;
 }

 statusMessage.textContent = "";

 games.forEach((game) => {
   const saved = isInBacklog(game.id);
   const card = document.createElement("article");
   card.className = "game-card";

   card.innerHTML = `
     <img
       src="${game.background_image || "https://via.placeholder.com/400x225?text=No+Image"}"
       alt="${game.name}"
       loading="lazy"
     />
     <div class="card-body">
       <h2>${game.name}</h2>
       <p class="meta">⭐ ${game.rating || "N/A"} | 📅 ${game.released || "TBA"}</p>
       <button class="save-btn" data-id="${game.id}" ${saved ? "disabled" : ""}>
         ${saved ? "✓ Saved in Backlog" : "+ Add to Backlog"}
       </button>
     </div>
   `;

   // Attach click listener to save the game to localStorage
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

// Load games from RAWG and display loading/error feedback
async function loadGames() {
 statusMessage.textContent = "Loading games...";
 gamesGrid.innerHTML = "";

 try {
   const games = await fetchGames({
     search: searchInput.value,
     platform: platformSelect.value
   });
   renderGames(games);
 } catch (error) {
   statusMessage.textContent = "Could not load games. Check your RAWG API key or connection.";
 }
}

// Event listeners for search and platform dropdown
searchForm.addEventListener("submit", (event) => {
 event.preventDefault();
 loadGames();
});

platformSelect.addEventListener("change", () => {
 loadGames();
});

// Initialize page on load
updateBacklogCount();
loadGames();