// =============================================================================
// VibeVerse - Music Library Module (Table + Grid Views, CRUD, Filter, Sort)
// =============================================================================

const VibeLibrary = {
    viewMode: 'table', // 'table' | 'grid'
    selectedGenre: 'ALL',
    sortBy: 'popular',
    searchQuery: '',

    async render() {
        const container = document.getElementById('page-library');
        const genres = VibeApp.state.genres;
        const songs = await this.fetchFilteredSongs();

        container.innerHTML = `
            <div class="page-header">
                <div>
                    <h1>Music Library</h1>
                    <p>Browse, search, filter by Java <code>Genre</code> enum, and manage your MySQL song catalog.</p>
                </div>
                <div style="display:flex;gap:10px;flex-wrap:wrap;">
                    <button class="btn btn-outline btn-sm" onclick="VibeLibrary.toggleView('table')" style="${this.viewMode === 'table' ? 'border-color:var(--neon-blue);color:#fff;' : ''}">
                        <i class="fa-solid fa-table-list"></i> Table
                    </button>
                    <button class="btn btn-outline btn-sm" onclick="VibeLibrary.toggleView('grid')" style="${this.viewMode === 'grid' ? 'border-color:var(--neon-blue);color:#fff;' : ''}">
                        <i class="fa-solid fa-grip"></i> Grid
                    </button>
                    <button class="btn btn-primary" onclick="VibeLibrary.openSongModal()">
                        <i class="fa-solid fa-plus"></i> Add Song
                    </button>
                </div>
            </div>

            <div class="filter-bar">
                <div class="chip-group">
                    <button class="chip ${this.selectedGenre === 'ALL' ? 'active' : ''}" onclick="VibeLibrary.setGenre('ALL')">All Genres</button>
                    ${genres.map((g) => `
                        <button class="chip ${this.selectedGenre === g.name ? 'active' : ''}" onclick="VibeLibrary.setGenre('${g.name}')">
                            ${escapeHtml(g.displayName)}
                        </button>
                    `).join('')}
                </div>
                <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
                    <input id="libSearchInput" type="text" class="input" style="width:230px;" placeholder="Filter library..." value="${escapeHtml(this.searchQuery)}">
                    <select id="libSortSelect" class="select select-inline">
                        <option value="popular" ${this.sortBy === 'popular' ? 'selected' : ''}>Sort: Most Played</option>
                        <option value="title" ${this.sortBy === 'title' ? 'selected' : ''}>Sort: Song Name</option>
                        <option value="artist" ${this.sortBy === 'artist' ? 'selected' : ''}>Sort: Artist</option>
                        <option value="recent" ${this.sortBy === 'recent' ? 'selected' : ''}>Sort: Recently Added</option>
                    </select>
                </div>
            </div>

            <div id="libraryResultsContainer">
                ${songs.length === 0 ? this.renderEmptyState() : (this.viewMode === 'table' ? this.renderTableView(songs) : this.renderGridView(songs))}
            </div>
        `;

        document.getElementById('libSearchInput').addEventListener('input', (e) => {
            this.searchQuery = e.target.value;
            this.refreshListOnly();
        });
        document.getElementById('libSortSelect').addEventListener('change', (e) => {
            this.sortBy = e.target.value;
            this.refreshListOnly();
        });
    },

    async fetchFilteredSongs() {
        let songs;
        if (this.searchQuery.trim()) {
            songs = await VibeApi.searchSongs(this.searchQuery.trim());
            if (this.selectedGenre !== 'ALL') {
                songs = songs.filter((s) => s.genre === this.selectedGenre);
            }
        } else if (this.selectedGenre !== 'ALL') {
            songs = await VibeApi.getSongsByGenre(this.selectedGenre);
        } else {
            songs = await VibeApi.getSongs(this.sortBy);
        }

        // Apply consistent client sort when combined with search/genre filter
        if (this.searchQuery.trim() || this.selectedGenre !== 'ALL') {
            songs = [...songs].sort((a, b) => {
                if (this.sortBy === 'title') return a.title.localeCompare(b.title);
                if (this.sortBy === 'artist') return a.artist.localeCompare(b.artist);
                if (this.sortBy === 'recent') return (b.songId || 0) - (a.songId || 0);
                return (b.playCount || 0) - (a.playCount || 0);
            });
        }
        return songs;
    },

    async refreshListOnly() {
        const songs = await this.fetchFilteredSongs();
        const container = document.getElementById('libraryResultsContainer');
        if (!container) return;
        container.innerHTML = songs.length === 0
            ? this.renderEmptyState()
            : (this.viewMode === 'table' ? this.renderTableView(songs) : this.renderGridView(songs));
    },

    toggleView(mode) {
        this.viewMode = mode;
        this.render();
    },

    setGenre(genre) {
        this.selectedGenre = genre;
        this.render();
    },

    renderEmptyState() {
        return `
            <div class="empty-state">
                <i class="fa-solid fa-music"></i>
                <h3>No matching songs found</h3>
                <p>Try clearing your search filter or add a new song to the library.</p>
            </div>
        `;
    },

    renderTableView(songs) {
        return `
            <div class="table-wrap">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Track</th>
                            <th>Artist</th>
                            <th>Album</th>
                            <th>Genre</th>
                            <th>Mood</th>
                            <th>Duration</th>
                            <th>Plays</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${songs.map((song) => {
                            const active = VibePlayer.currentSong && VibePlayer.currentSong.songId === song.songId;
                            return `
                                <tr class="${active ? 'playing' : ''}">
                                    <td>#${song.songId}</td>
                                    <td>
                                        <div class="table-song-cell">
                                            <img src="${escapeHtml(song.coverUrl)}" alt="${escapeHtml(song.title)}" class="track-thumb">
                                            <span style="font-weight:600;">${escapeHtml(song.title)}</span>
                                        </div>
                                    </td>
                                    <td>${escapeHtml(song.artist)}</td>
                                    <td style="color:var(--text-muted);">${escapeHtml(song.album)}</td>
                                    <td><span class="genre-badge">${escapeHtml(song.genre)}</span></td>
                                    <td style="color:var(--text-secondary);">${escapeHtml(song.mood)}</td>
                                    <td>${formatDuration(song.duration)}</td>
                                    <td>${song.playCount}</td>
                                    <td>
                                        <div class="table-actions">
                                            <button class="icon-btn" title="Play Song" onclick="VibeLibrary.playFromLibrary(${song.songId})">
                                                <i class="fa-solid fa-play"></i>
                                            </button>
                                            <button class="icon-btn ${song.favourite ? 'liked' : ''}" title="Favourite" onclick="VibeApp.toggleFavourite(${song.songId})">
                                                <i class="${song.favourite ? 'fa-solid' : 'fa-regular'} fa-heart"></i>
                                            </button>
                                            <button class="icon-btn" title="Add to Playlist" onclick="VibePlaylists.openAddToPlaylistModal(${song.songId})">
                                                <i class="fa-solid fa-list-plus fa-folder-plus"></i>
                                            </button>
                                            <button class="icon-btn" title="Edit Song" onclick="VibeLibrary.openSongModal(${song.songId})">
                                                <i class="fa-solid fa-pen-to-square"></i>
                                            </button>
                                            <button class="icon-btn" title="Delete Song" onclick="VibeLibrary.confirmDeleteSong(${song.songId})">
                                                <i class="fa-solid fa-trash"></i>
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            </div>
        `;
    },

    renderGridView(songs) {
        return `
            <div class="card-grid">
                ${songs.map((song) => `
                    <article class="song-card">
                        <div class="song-cover-wrap">
                            <img src="${escapeHtml(song.coverUrl)}" alt="${escapeHtml(song.title)}">
                            <button class="card-play-overlay" onclick="VibeLibrary.playFromLibrary(${song.songId})" title="Play ${escapeHtml(song.title)}">
                                <i class="fa-solid fa-play"></i>
                            </button>
                        </div>
                        <div>
                            <div class="song-card-title">${escapeHtml(song.title)}</div>
                            <div class="song-card-artist">${escapeHtml(song.artist)} • ${escapeHtml(song.album)}</div>
                        </div>
                        <div class="song-card-footer">
                            <span class="genre-badge">${escapeHtml(song.genre)}</span>
                            <span style="font-size:0.76rem;color:var(--text-muted);">${formatDuration(song.duration)} • ${song.playCount} plays</span>
                        </div>
                        <div class="table-actions" style="justify-content:space-between;border-top:1px solid var(--border-subtle);padding-top:8px;">
                            <button class="icon-btn ${song.favourite ? 'liked' : ''}" title="Favourite" onclick="VibeApp.toggleFavourite(${song.songId})">
                                <i class="${song.favourite ? 'fa-solid' : 'fa-regular'} fa-heart"></i>
                            </button>
                            <button class="icon-btn" title="Add to Playlist" onclick="VibePlaylists.openAddToPlaylistModal(${song.songId})">
                                <i class="fa-solid fa-folder-plus"></i>
                            </button>
                            <button class="icon-btn" title="Edit Song" onclick="VibeLibrary.openSongModal(${song.songId})">
                                <i class="fa-solid fa-pen-to-square"></i>
                            </button>
                            <button class="icon-btn" title="Delete Song" onclick="VibeLibrary.confirmDeleteSong(${song.songId})">
                                <i class="fa-solid fa-trash"></i>
                            </button>
                        </div>
                    </article>
                `).join('')}
            </div>
        `;
    },

    async playFromLibrary(songId) {
        const songs = await this.fetchFilteredSongs();
        const target = songs.find((s) => s.songId === songId) || VibeApp.state.songs.find((s) => s.songId === songId);
        if (target) {
            await VibePlayer.playSong(target, songs);
        }
    },

    openSongModal(songId = null) {
        const existing = songId ? VibeApp.state.songs.find((s) => s.songId === songId) : null;
        const genres = VibeApp.state.genres;
        const moods = ['Happy', 'Sad', 'Energetic', 'Relaxed', 'Focused', 'Romantic'];

        const html = `
            <form id="songForm" class="form-grid">
                <div class="form-field">
                    <label for="songTitle">Song Title *</label>
                    <input id="songTitle" class="input" required maxlength="150" value="${escapeHtml(existing?.title || '')}" placeholder="e.g., Midnight Neon">
                </div>
                <div class="form-field">
                    <label for="songArtist">Artist Name *</label>
                    <input id="songArtist" class="input" required maxlength="120" value="${escapeHtml(existing?.artist || '')}" placeholder="e.g., Aria Nova">
                </div>
                <div class="form-field">
                    <label for="songAlbum">Album Name *</label>
                    <input id="songAlbum" class="input" required maxlength="120" value="${escapeHtml(existing?.album || '')}" placeholder="e.g., Electric Dreams">
                </div>
                <div class="form-field">
                    <label for="songGenre">Genre (Java Enum) *</label>
                    <select id="songGenre" class="select" required>
                        ${genres.map((g) => `<option value="${g.name}" ${existing?.genre === g.name ? 'selected' : ''}>${escapeHtml(g.displayName)} (${g.name})</option>`).join('')}
                    </select>
                </div>
                <div class="form-field">
                    <label for="songDuration">Duration (seconds) *</label>
                    <input id="songDuration" type="number" min="1" max="3600" class="input" required value="${existing?.duration || 24}">
                </div>
                <div class="form-field">
                    <label for="songMood">Mood *</label>
                    <select id="songMood" class="select" required>
                        ${moods.map((m) => `<option value="${m}" ${existing?.mood === m ? 'selected' : ''}>${m}</option>`).join('')}
                    </select>
                </div>
                <div class="form-field full">
                    <label for="songCover">Album Artwork URL *</label>
                    <input id="songCover" class="input" required maxlength="500" value="${escapeHtml(existing?.coverUrl || '/assets/covers/cover-01.svg')}">
                </div>
                <div class="form-field full">
                    <label for="songAudio">Audio URL (WAV/MP3/OGG) *</label>
                    <input id="songAudio" class="input" required maxlength="500" value="${escapeHtml(existing?.audioUrl || '/assets/audio/track-01.wav')}">
                </div>
                <div class="form-field full form-actions">
                    <button type="button" class="btn btn-outline" onclick="closeModal()">Cancel</button>
                    <button type="submit" class="btn btn-primary">${existing ? 'Save Changes' : 'Add Song'}</button>
                </div>
            </form>
        `;
        openModal(existing ? `Edit Song: ${existing.title}` : 'Add New Song', html);

        document.getElementById('songForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const payload = {
                title: document.getElementById('songTitle').value.trim(),
                artist: document.getElementById('songArtist').value.trim(),
                album: document.getElementById('songAlbum').value.trim(),
                genre: document.getElementById('songGenre').value,
                duration: Number(document.getElementById('songDuration').value),
                mood: document.getElementById('songMood').value,
                coverUrl: document.getElementById('songCover').value.trim(),
                audioUrl: document.getElementById('songAudio').value.trim()
            };

            if (!payload.title || !payload.artist || !payload.album || !payload.coverUrl || !payload.audioUrl || payload.duration < 1) {
                showToast('Please fill in all required song fields with valid values.', 'error');
                return;
            }

            try {
                if (existing) {
                    await VibeApi.updateSong(existing.songId, payload);
                    showToast(`Updated "${payload.title}"`, 'success');
                } else {
                    await VibeApi.createSong(payload);
                    showToast(`Added "${payload.title}" to Music Library`, 'success');
                }
                closeModal();
                await VibeApp.reloadAllData();
                await VibeApp.renderCurrentPage();
            } catch (err) {
                showToast(err.message, 'error');
            }
        });
    },

    confirmDeleteSong(songId) {
        const song = VibeApp.state.songs.find((s) => s.songId === songId);
        if (!song) return;
        openModal('Confirm Delete Song', `
            <p style="margin-bottom:18px;color:var(--text-muted);">
                Are you sure you want to permanently delete <strong>${escapeHtml(song.title)}</strong> by ${escapeHtml(song.artist)}?
                This will also remove it from playlists, favourites, and listening history.
            </p>
            <div class="form-actions">
                <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
                <button id="confirmDeleteSongBtn" class="btn btn-danger">Delete Song</button>
            </div>
        `);

        document.getElementById('confirmDeleteSongBtn').addEventListener('click', async () => {
            try {
                await VibeApi.deleteSong(songId);
                closeModal();
                showToast(`Deleted "${song.title}"`, 'success');
                await VibeApp.reloadAllData();
                await VibeApp.renderCurrentPage();
            } catch (err) {
                showToast(err.message, 'error');
            }
        });
    }
};
