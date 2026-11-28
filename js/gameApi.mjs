// js/gameApi.mjs
// Handles all API calls for GamePulse

const RAWG_BASE_URL = "https://api.rawg.io/api";

// Paste your RAWG API key inside the quotes below
const RAWG_API_KEY = "f56d42bd86af402daa835ee36b84d244";

/**
* Fetches a list of games from RAWG using optional search keywords and platform filters.
*/
export async function fetchGames({ search = "", platform = "", pageSize = 12 } = {}) {
 // Build query parameters safely using URLSearchParams
 const params = new URLSearchParams({
   key: RAWG_API_KEY,
   page_size: pageSize,
   // Exclude adult/NSFW tags so results stay clean for coursework and demos
   exclude_tags: "nsfw,hentai,sexual-content,nudity"
 });

 if (search.trim() !== "") {
   params.append("search", search.trim());
 }

 if (platform !== "") {
   params.append("platforms", platform);
 }

 // Sort by highest rating when browsing without a search term
 if (search.trim() === "") {
   params.append("ordering", "-rating");
 }

 const url = `${RAWG_BASE_URL}/games?${params.toString()}`;

 try {
   // Request the game list from RAWG
   const response = await fetch(url);
   if (!response.ok) {
     throw new Error(`RAWG error: ${response.status}`);
   }
   const data = await response.json();
   return data.results || [];
 } catch (error) {
   console.error("Failed to fetch games:", error);
   throw error;
 }
}

/**
* Fetches full details for a single game by its RAWG ID.
*/
export async function fetchGameDetails(gameId) {
 const url = `${RAWG_BASE_URL}/games/${gameId}?key=${RAWG_API_KEY}`;

 try {
   const response = await fetch(url);
   if (!response.ok) {
     throw new Error(`RAWG detail error: ${response.status}`);
   }
   return await response.json();
 } catch (error) {
   console.error("Failed to fetch game details:", error);
   throw error;
 }
}

/**
* Fetches free-to-play PC/Browser games from the FreeToGame public API.
* Uses a CORS-friendly proxy fallback if browser CORS blocks direct access.
*/
export async function fetchFreeToPlayGames() {
 const targetUrl = "https://www.freetogame.com/api/games";
 const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(targetUrl)}`;

 try {
   const response = await fetch(proxyUrl);
   if (!response.ok) {
     throw new Error(`FreeToGame error: ${response.status}`);
   }
   const games = await response.json();
   // Return the first 12 games so the grid stays clean
   return games.slice(0, 12);
 } catch (error) {
   console.error("Failed to fetch FreeToGame list:", error);
   throw error;
 }
}