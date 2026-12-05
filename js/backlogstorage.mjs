// js/backlogstorage.mjs
// Manages saved backlog games in localStorage

const STORAGE_KEY = "gamepulse_backlog";

/**
 * Reads saved backlog games from localStorage.
 * Returns an empty array if none exist yet.
 */
export function getBacklog() {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : [];
}

/**
 * Checks whether a game ID is already in the backlog.
 */
export function isInBacklog(gameId) {
  const list = getBacklog();
  return list.some((game) => game.id === gameId);
}

/**
 * Adds a game to localStorage if it isn't already saved.
 */
export function addToBacklog(game) {
  const list = getBacklog();

  // Avoid saving duplicate games
  if (list.some((item) => item.id === game.id)) {
    return list;
  }

  const savedGame = {
    id: game.id,
    name: game.name,
    background_image: game.background_image || "",
    rating: game.rating || "N/A",
    released: game.released || "TBA",
    status: "Want to Play"
  };

  list.push(savedGame);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  return list;
}

/**
 * Updates the play status ("Want to Play", "Playing", "Completed") for a saved game.
 */
export function updateBacklogStatus(gameId, newStatus) {
  const list = getBacklog();
  const updatedList = list.map((game) => {
    if (game.id === gameId) {
      return { ...game, status: newStatus };
    }
    return game;
  });

  localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
  return updatedList;
}

/**
 * Removes a game from localStorage by its ID.
 */
export function removeFromBacklog(gameId) {
  const list = getBacklog();
  const updatedList = list.filter((game) => game.id !== gameId);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
  return updatedList;
}