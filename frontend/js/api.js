// =============================================================================
// VibeVerse - REST API Client & Shared UI Helpers
// =============================================================================

const API_BASE = window.location.port === '8080' || window.location.port === ''
    ? '/api'
    : 'http://localhost:8080/api';

async function apiRequest(path, options = {}) {
    const config = {
        headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
        ...options
    };
    const response = await fetch(`${API_BASE}${path}`, config);
    const contentType = response.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await response.json() : await response.text();

    if (!response.ok) {
        const message = (data && data.message) ? data.message : `Request failed (${response.status})`;
        throw new Error(message);
    }
    return data;
}

const VibeApi = {
    // Songs & Genres
    getSongs: (sort = '') => apiRequest(`/songs${sort ? `?sort=${encodeURIComponent(sort)}` : ''}`),
    getSong: (id) => apiRequest(`/songs/${id}`),
    searchSongs: (q) => apiRequest(`/songs/search?q=${encodeURIComponent(q)}`),
    getSongsByGenre: (genre) => apiRequest(`/songs/genre/${encodeURIComponent(genre)}`),
    getSongsByMood: (mood) => apiRequest(`/songs/mood/${encodeURIComponent(mood)}`),
    getSurpriseSong: () => apiRequest('/songs/surprise'),
    createSong: (song) => apiRequest('/songs', { method: 'POST', body: JSON.stringify(song) }),
    updateSong: (id, song) => apiRequest(`/songs/${id}`, { method: 'PUT', body: JSON.stringify(song) }),
    deleteSong: (id) => apiRequest(`/songs/${id}`, { method: 'DELETE' }),
    getGenres: () => apiRequest('/genres'),

    // Playlists
    getPlaylists: () => apiRequest('/playlists'),
    getPlaylistDetails: (id) => apiRequest(`/playlists/${id}`),
    createPlaylist: (pl) => apiRequest('/playlists', { method: 'POST', body: JSON.stringify(pl) }),
    updatePlaylist: (id, pl) => apiRequest(`/playlists/${id}`, { method: 'PUT', body: JSON.stringify(pl) }),
    deletePlaylist: (id) => apiRequest(`/playlists/${id}`, { method: 'DELETE' }),
    addSongToPlaylist: (playlistId, songId) => apiRequest(`/playlists/${playlistId}/songs/${songId}`, { method: 'POST' }),
    addSongsBatchToPlaylist: (playlistId, songIds) => apiRequest(`/playlists/${playlistId}/songs/batch`, {
        method: 'POST',
        body: JSON.stringify({ songIds })
    }),
    removeSongFromPlaylist: (playlistId, songId) => apiRequest(`/playlists/${playlistId}/songs/${songId}`, { method: 'DELETE' }),
    generateQuickMix: (genre) => apiRequest(`/playlists/quick-mix/${encodeURIComponent(genre)}`, { method: 'POST' }),

    // Favourites
    getFavourites: (q = '') => apiRequest(`/favourites${q ? `?q=${encodeURIComponent(q)}` : ''}`),
    addFavourite: (songId) => apiRequest(`/favourites/${songId}`, { method: 'POST' }),
    removeFavourite: (songId) => apiRequest(`/favourites/${songId}`, { method: 'DELETE' }),

    // Player & Stack History
    playSong: (songId) => apiRequest(`/player/play/${songId}`, { method: 'POST' }),
    pauseSong: () => apiRequest('/player/pause', { method: 'POST' }),
    nextSong: () => apiRequest('/player/next', { method: 'POST' }),
    previousSong: () => apiRequest('/player/previous', { method: 'POST' }),
    switchPlayerMode: (mode) => apiRequest('/player/mode', { method: 'POST', body: JSON.stringify({ mode }) }),
    getCurrentPlayer: () => apiRequest('/player/current'),
    getPlaybackHistory: () => apiRequest('/player/history'),
    undoLastPlayed: () => apiRequest('/player/history/last', { method: 'DELETE' }),

    // Reports & User Goal
    getOverviewReport: () => apiRequest('/reports/overview'),
    getGenreReport: () => apiRequest('/reports/genres'),
    getWeeklyReport: () => apiRequest('/reports/weekly'),
    getTopSongsReport: (limit = 8) => apiRequest(`/reports/top-songs?limit=${limit}`),
    getTopArtistsReport: (limit = 6) => apiRequest(`/reports/top-artists?limit=${limit}`),
    updateDailyGoal: (dailyGoalMinutes) => apiRequest('/users/goal', {
        method: 'PUT',
        body: JSON.stringify({ dailyGoalMinutes })
    }),

    // Recommendations & About
    getRecommendations: () => apiRequest('/recommendations'),
    getMoodRecommendations: (mood) => apiRequest(`/recommendations/mood/${encodeURIComponent(mood)}`),
    getAbout: () => apiRequest('/about')
};

function escapeHtml(text) {
    if (text === null || text === undefined) return '';
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function formatDuration(totalSeconds) {
    const secs = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins}:${rem.toString().padStart(2, '0')}`;
}

function formatTotalMinutes(totalSeconds) {
    const secs = Math.max(0, Number(totalSeconds) || 0);
    if (secs < 60) return `${secs}s`;
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
}

function formatTimestamp(isoString) {
    if (!isoString) return 'Just now';
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return isoString;
    return d.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icon = type === 'error' ? 'fa-circle-exclamation' : type === 'success' ? 'fa-circle-check' : 'fa-bolt';
    toast.innerHTML = `<i class="fa-solid ${icon}"></i><span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(-6px)';
        setTimeout(() => toast.remove(), 220);
    }, 3200);
}

function openModal(title, htmlBody) {
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalBody').innerHTML = htmlBody;
    document.getElementById('modalOverlay').classList.remove('hidden');
}

function closeModal() {
    document.getElementById('modalOverlay').classList.add('hidden');
    document.getElementById('modalBody').innerHTML = '';
}
