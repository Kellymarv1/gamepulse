// js/gameApi.mjs
// Handles all API calls for GamePulse

const RAWG_BASE_URL = "https://api.rawg.io/api";

// RAWG API key for game discovery and details
const RAWG_API_KEY = "f56d42bd86af402daa835ee36b84d244";

/**
 * Fetches a list of games from RAWG using optional search keywords and platform filters.
 */
export async function fetchGames({ search = "", platform = "", pageSize = 12 } = {}) {
  const params = new URLSearchParams({
    key: RAWG_API_KEY,
    page_size: pageSize,
    exclude_tags: "nsfw,hentai,sexual-content,nudity"
  });

  if (search.trim() !== "") {
    params.append("search", search.trim());
  }

  if (platform !== "") {
    params.append("platforms", platform);
  }

  if (search.trim() === "") {
    params.append("ordering", "-rating");
  }

  const url = `${RAWG_BASE_URL}/games?${params.toString()}`;

  try {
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
 * Fetches free-to-play games from the FreeToGame third-party API,
 * falling back to a CORS proxy if direct browser access is blocked.
 * @returns {Promise<Array>} Array of game objects from FreeToGame
 */
export async function fetchFreeToGameList() {
  const targetUrl = "https://www.freetogame.com/api/games";
  const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(targetUrl)}`;

  try {
    const response = await fetch(targetUrl);
    if (!response.ok) {
      throw new Error(`FreeToGame request failed with status ${response.status}`);
    }
    return await response.json();
  } catch (directError) {
    console.warn("Direct FreeToGame fetch failed, trying proxy fallback:", directError);
    try {
      const proxyResponse = await fetch(proxyUrl);
      if (!proxyResponse.ok) {
        throw new Error(`FreeToGame proxy failed with status ${proxyResponse.status}`);
      }
      return await proxyResponse.json();
    } catch (proxyError) {
      console.error("Failed to fetch FreeToGame list:", proxyError);
      throw proxyError;
    }
  }
}