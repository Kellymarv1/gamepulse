// js/backlogStorage.mjs
// Manages saving and retrieving the user's game backlog in localStorage

const STORAGE_KEY = "gamepulse_backlog";

/**
* Reads the saved backlog array from localStorage.
* Returns an empty array if nothing is saved yet.
*/
export function getBacklog() {
 const raw = localStorage.getItem(STORAGE_KEY);
 return raw ? JSON.parse(raw) : [];
}

/**
* Checks whether a game ID is already saved in the backlog.
*/
export function isInBacklog(gameId) {
 const list = getBacklog();
 return list.some((item) => item.id === gameId);
}

/**
* Adds a game object to localStorage if it isn't already saved.
*/
export function addToBacklog(game) {
 const list = getBacklog();

 // Prevent duplicate entries
 if (list.some((item) => item.id === game.id)) {
   return list;
 }

 // Save only the fields we need to keep storage lightweight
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
* Removes a game from localStorage by ID.
*/
export function removeFromBacklog(gameId) {
 const list = getBacklog();
 const updated = list.filter((item) => item.id !== gameId);
 localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
 return updated;
}