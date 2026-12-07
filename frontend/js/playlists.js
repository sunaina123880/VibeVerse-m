// =============================================================================
// VibeVerse - Playlist Management & Quick Mix Generator
// =============================================================================

const VibePlaylists = {
    selectedPlaylistId: null,
    selectedPlaylistDetail: null,

    async render() {
        const container = document.getElementById('page-playlists');
        const playlists = VibeApp.state.playlists;
        const genres = VibeApp.state.genres;

        if (!this.selectedPlaylistId && playlists.length > 0) {
            this.selectedPlaylistId = playlists[0].playlistId;
        }
        if (this.selectedPlaylistId) {
            try {
                this.selectedPlaylistDetail = await VibeApi.getPlaylistDetails(this.selectedPlaylistId);
            } catch (_) {
                this.selectedPlaylistId = playlists[0]?.playlistId || null;
                this.selectedPlaylistDetail = this.selectedPlaylistId
                    ? await VibeApi.getPlaylistDetails(this.selectedPlaylistId)
                    : null;
            }
        } else {
            this.selectedPlaylistDetail = null;
        }

        container.innerHTML = `
            <div class="page-header">
                <div>
                    <h1>My Playlists</h1>
                    <p>Create, organize, shuffle, and auto-generate Quick Mixes stored in MySQL.</p>
                </div>
                <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
                    <select id="quickMixGenre" class="select select-inline">
                        ${genres.map((g) => `<option value="${g.name}">${escapeHtml(g.displayName)} Quick Mix</option>`).join('')}
                    </select>
                    <button class="btn btn-outline" onclick="VibePlaylists.generateQuickMix()">
                        <i class="fa-solid fa-wand-magic-sparkles"></i> Quick Mix
                    </button>
                    <button class="btn btn-primary" onclick="VibePlaylists.openCreatePlaylistModal()">
                        <i class="fa-solid fa-plus"></i> Create Playlist
                    </button>
                </div>
            </div>

            <div class="playlist-layout">
                <div class="glass-card">
                    <h3 class="section-title" style="margin-bottom:14px;">
                        <i class="fa-solid fa-folder-music fa-layer-group"></i> All Playlists (${playlists.length})
                    </h3>
                    <div class="track-list">
                        ${playlists.length === 0 ? `<div class="empty-state"><p>No playlists yet.</p></div>` : playlists.map((pl) => `
                            <div class="track-row ${pl.playlistId === this.selectedPlaylistId ? 'playing' : ''}"
                                 style="cursor:pointer;"
                                 onclick="VibePlaylists.selectPlaylist(${pl.playlistId})">
                                <img src="${escapeHtml(pl.coverUrl || '/assets/covers/default-cover.svg')}" alt="${escapeHtml(pl.playlistName)}" class="track-thumb">
                                <div class="track-info">
                                    <div class="track-title">${escapeHtml(pl.playlistName)}</div>
                                    <div class="track-sub">${pl.songCount} songs • ${formatTotalMinutes(pl.totalDuration)}</div>
                                </div>
                                <i class="fa-solid fa-chevron-right" style="color:var(--text-muted);font-size:0.8rem;"></i>
                            </div>
                        `).join('')}
                    </div>
                </div>

                <div class="glass-card">
                    ${this.selectedPlaylistDetail ? this.renderDetailView(this.selectedPlaylistDetail) : `
                        <div class="empty-state">
                            <i class="fa-solid fa-list-ul"></i>
                            <h3>Select or create a playlist</h3>
                            <p>Your mixes, song counts, and total durations will appear here.</p>
                        </div>
                    `}
                </div>
            </div>
        `;
    },

    renderDetailView(pl) {
        const songs = pl.songs || [];
        return `
            <div class="playlist-detail-banner">
                <img src="${escapeHtml(pl.coverUrl || '/assets/covers/default-cover.svg')}" alt="${escapeHtml(pl.playlistName)}" class="playlist-detail-cover">
                <div style="flex:1;min-width:220px;">
                    <span class="genre-badge" style="margin-bottom:8px;">PLAYLIST</span>
                    <h2 style="font-size:1.65rem;margin-bottom:4px;">${escapeHtml(pl.playlistName)}</h2>
                    <p style="color:var(--text-secondary);font-size:0.9rem;margin-bottom:10px;">
                        ${escapeHtml(pl.description || 'Custom VibeVerse playlist')}
                    </p>
                    <div style="font-size:0.82rem;color:var(--text-muted);display:flex;gap:16px;flex-wrap:wrap;margin-bottom:14px;">
                        <span><i class="fa-solid fa-music"></i> ${pl.songCount} songs</span>
                        <span><i class="fa-solid fa-clock"></i> ${formatTotalMinutes(pl.totalDuration)}</span>
                        <span><i class="fa-solid fa-calendar"></i> Created ${formatTimestamp(pl.createdAt)}</span>
                    </div>
                    <div style="display:flex;gap:8px;flex-wrap:wrap;">
                        <button class="btn btn-primary btn-sm" onclick="VibePlaylists.playPlaylist(${pl.playlistId}, false)" ${songs.length === 0 ? 'disabled' : ''}>
                            <i class="fa-solid fa-play"></i> Play All
                        </button>
                        <button class="btn btn-outline btn-sm" onclick="VibePlaylists.playPlaylist(${pl.playlistId}, true)" ${songs.length === 0 ? 'disabled' : ''}>
                            <i class="fa-solid fa-shuffle"></i> Shuffle
                        </button>
                        <button class="btn btn-outline btn-sm" onclick="VibePlaylists.repeatPlaylist(${pl.playlistId})" ${songs.length === 0 ? 'disabled' : ''}>
                            <i class="fa-solid fa-repeat"></i> Repeat
                        </button>
                        <button class="btn btn-outline btn-sm" onclick="VibePlaylists.openBatchAddSongsModal(${pl.playlistId})">
                            <i class="fa-solid fa-plus"></i> Add Songs
                        </button>
                        <button class="btn btn-outline btn-sm" onclick="VibePlaylists.openEditPlaylistModal(${pl.playlistId})">
                            <i class="fa-solid fa-pen"></i> Rename
                        </button>
                        <button class="btn btn-danger btn-sm" onclick="VibePlaylists.confirmDeletePlaylist(${pl.playlistId})">
                            <i class="fa-solid fa-trash"></i> Delete
                        </button>
                    </div>
                </div>
            </div>

            ${songs.length === 0 ? `
                <div class="empty-state">
                    <i class="fa-solid fa-compact-disc"></i>
                    <h3>This playlist is empty</h3>
                    <p>Click "Add Songs" above to select tracks from your Music Library.</p>
                </div>
            ` : `
                <div class="track-list">
                    ${songs.map((song, idx) => `
                        <div class="track-row ${VibePlayer.currentSong?.songId === song.songId ? 'playing' : ''}">
                            <span style="width:24px;color:var(--text-muted);font-size:0.82rem;">${idx + 1}</span>
                            <img src="${escapeHtml(song.coverUrl)}" alt="${escapeHtml(song.title)}" class="track-thumb">
                            <div class="track-info">
                                <div class="track-title">${escapeHtml(song.title)}</div>
                                <div class="track-sub">${escapeHtml(song.artist)} • ${escapeHtml(song.album)} • ${escapeHtml(song.genre)}</div>
                            </div>
                            <span class="time-label">${formatDuration(song.duration)}</span>
                            <button class="icon-btn" title="Play Song" onclick="VibePlaylists.playSongInPlaylist(${pl.playlistId}, ${song.songId})">
                                <i class="fa-solid fa-play"></i>
                            </button>
                            <button class="icon-btn" title="Remove from Playlist" onclick="VibePlaylists.removeSong(${pl.playlistId}, ${song.songId})">
                                <i class="fa-solid fa-xmark"></i>
                            </button>
                        </div>
                    `).join('')}
                </div>
            `}
        `;
    },

    async selectPlaylist(playlistId) {
        this.selectedPlaylistId = playlistId;
        await this.render();
    },

    async playPlaylist(playlistId, shuffle = false) {
        const detail = await VibeApi.getPlaylistDetails(playlistId);
        const songs = detail.songs || [];
        if (songs.length === 0) return;

        let queue = [...songs];
        if (shuffle) {
            for (let i = queue.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [queue[i], queue[j]] = [queue[j], queue[i]];
            }
            VibePlayer.isShuffle = true;
            document.getElementById('bpShuffleBtn').classList.add('toggle-on');
        }
        await VibePlayer.playSong(queue[0], queue);
    },

    async repeatPlaylist(playlistId) {
        VibePlayer.repeatMode = 'playlist';
        const repeatBtn = document.getElementById('bpRepeatBtn');
        repeatBtn.classList.add('toggle-on');
        repeatBtn.title = 'Repeat Mode: PLAYLIST';
        await this.playPlaylist(playlistId, false);
        showToast('Playing playlist on Repeat mode', 'success');
    },

    async playSongInPlaylist(playlistId, songId) {
        const detail = await VibeApi.getPlaylistDetails(playlistId);
        const songs = detail.songs || [];
        const target = songs.find((s) => s.songId === songId);
        if (target) {
            await VibePlayer.playSong(target, songs);
        }
    },

    async removeSong(playlistId, songId) {
        try {
            await VibeApi.removeSongFromPlaylist(playlistId, songId);
            showToast('Song removed from playlist', 'success');
            await VibeApp.reloadAllData();
            await this.render();
        } catch (err) {
            showToast(err.message, 'error');
        }
    },

    async generateQuickMix() {
        const genre = document.getElementById('quickMixGenre').value;
        try {
            const created = await VibeApi.generateQuickMix(genre);
            this.selectedPlaylistId = created.playlistId;
            showToast(`Generated "${created.playlistName}" (${created.songCount} songs)`, 'success');
            await VibeApp.reloadAllData();
            await this.render();
        } catch (err) {
            showToast(err.message, 'error');
        }
    },

    openCreatePlaylistModal() {
        const allSongs = VibeApp.state.songs;
        const html = `
            <form id="createPlaylistForm" class="form-grid">
                <div class="form-field full">
                    <label for="plName">Playlist Name *</label>
                    <input id="plName" class="input" required maxlength="120" placeholder="e.g., Sunset Synth Drive">
                </div>
                <div class="form-field full">
                    <label for="plDesc">Description</label>
                    <textarea id="plDesc" class="textarea" rows="2" maxlength="500" placeholder="Describe the vibe of this playlist..."></textarea>
                </div>
                <div class="form-field full">
                    <label for="plCover">Cover Artwork URL</label>
                    <input id="plCover" class="input" value="/assets/covers/playlist-01.svg">
                </div>
                <div class="form-field full">
                    <label>Select Initial Songs (Optional)</label>
                    <div class="song-checklist">
                        ${allSongs.map((s) => `
                            <label class="check-row">
                                <input type="checkbox" name="plSongCheck" value="${s.songId}">
                                <span style="flex:1;font-size:0.85rem;"><strong>${escapeHtml(s.title)}</strong> — ${escapeHtml(s.artist)}</span>
                                <span class="genre-badge">${escapeHtml(s.genre)}</span>
                            </label>
                        `).join('')}
                    </div>
                </div>
                <div class="form-field full form-actions">
                    <button type="button" class="btn btn-outline" onclick="closeModal()">Cancel</button>
                    <button type="submit" class="btn btn-primary">Create Playlist</button>
                </div>
            </form>
        `;
        openModal('Create New Playlist', html);

        document.getElementById('createPlaylistForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const selectedIds = Array.from(document.querySelectorAll('input[name="plSongCheck"]:checked'))
                .map((cb) => ({ songId: Number(cb.value) }));

            const payload = {
                playlistName: document.getElementById('plName').value.trim(),
                description: document.getElementById('plDesc').value.trim(),
                coverUrl: document.getElementById('plCover').value.trim() || '/assets/covers/default-cover.svg',
                songs: selectedIds
            };
            if (!payload.playlistName) {
                showToast('Playlist name is required.', 'error');
                return;
            }
            try {
                const created = await VibeApi.createPlaylist(payload);
                this.selectedPlaylistId = created.playlistId;
                closeModal();
                showToast(`Created playlist "${created.playlistName}"`, 'success');
                await VibeApp.reloadAllData();
                await VibeApp.renderCurrentPage();
            } catch (err) {
                showToast(err.message, 'error');
            }
        });
    },

    async openEditPlaylistModal(playlistId) {
        const pl = await VibeApi.getPlaylistDetails(playlistId);
        const html = `
            <form id="editPlaylistForm" class="form-grid">
                <div class="form-field full">
                    <label for="editPlName">Playlist Name *</label>
                    <input id="editPlName" class="input" required maxlength="120" value="${escapeHtml(pl.playlistName)}">
                </div>
                <div class="form-field full">
                    <label for="editPlDesc">Description</label>
                    <textarea id="editPlDesc" class="textarea" rows="2" maxlength="500">${escapeHtml(pl.description || '')}</textarea>
                </div>
                <div class="form-field full">
                    <label for="editPlCover">Cover Artwork URL</label>
                    <input id="editPlCover" class="input" value="${escapeHtml(pl.coverUrl || '/assets/covers/default-cover.svg')}">
                </div>
                <div class="form-field full form-actions">
                    <button type="button" class="btn btn-outline" onclick="closeModal()">Cancel</button>
                    <button type="submit" class="btn btn-primary">Save Playlist</button>
                </div>
            </form>
        `;
        openModal('Rename / Edit Playlist', html);

        document.getElementById('editPlaylistForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
                await VibeApi.updatePlaylist(playlistId, {
                    playlistName: document.getElementById('editPlName').value.trim(),
                    description: document.getElementById('editPlDesc').value.trim(),
                    coverUrl: document.getElementById('editPlCover').value.trim()
                });
                closeModal();
                showToast('Playlist updated', 'success');
                await VibeApp.reloadAllData();
                await this.render();
            } catch (err) {
                showToast(err.message, 'error');
            }
        });
    },

    confirmDeletePlaylist(playlistId) {
        const pl = VibeApp.state.playlists.find((p) => p.playlistId === playlistId);
        if (!pl) return;
        openModal('Confirm Delete Playlist', `
            <p style="margin-bottom:18px;color:var(--text-muted);">
                Delete playlist <strong>${escapeHtml(pl.playlistName)}</strong>? Songs remain safely in your Music Library.
            </p>
            <div class="form-actions">
                <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
                <button id="confirmDeletePlBtn" class="btn btn-danger">Delete Playlist</button>
            </div>
        `);
        document.getElementById('confirmDeletePlBtn').addEventListener('click', async () => {
            try {
                await VibeApi.deletePlaylist(playlistId);
                if (this.selectedPlaylistId === playlistId) {
                    this.selectedPlaylistId = null;
                }
                closeModal();
                showToast(`Deleted playlist "${pl.playlistName}"`, 'success');
                await VibeApp.reloadAllData();
                await this.render();
            } catch (err) {
                showToast(err.message, 'error');
            }
        });
    },

    async openBatchAddSongsModal(playlistId) {
        const detail = await VibeApi.getPlaylistDetails(playlistId);
        const existingIds = new Set((detail.songs || []).map((s) => s.songId));
        const availableSongs = VibeApp.state.songs.filter((s) => !existingIds.has(s.songId));

        if (availableSongs.length === 0) {
            openModal('Add Songs to Playlist', `
                <p style="color:var(--text-muted);margin-bottom:16px;">
                    All songs in your Music Library are already in <strong>${escapeHtml(detail.playlistName)}</strong> (duplicates are prevented).
                </p>
                <div class="form-actions"><button class="btn btn-primary" onclick="closeModal()">Done</button></div>
            `);
            return;
        }

        openModal(`Add Songs to "${detail.playlistName}"`, `
            <form id="batchAddSongsForm">
                <p style="font-size:0.84rem;color:var(--text-muted);margin-bottom:10px;">
                    Select one or more songs below. Songs already in this playlist are hidden to prevent duplicates.
                </p>
                <div class="song-checklist">
                    ${availableSongs.map((s) => `
                        <label class="check-row">
                            <input type="checkbox" name="batchSong" value="${s.songId}">
                            <span style="flex:1;font-size:0.86rem;"><strong>${escapeHtml(s.title)}</strong> — ${escapeHtml(s.artist)}</span>
                            <span class="genre-badge">${escapeHtml(s.genre)}</span>
                        </label>
                    `).join('')}
                </div>
                <div class="form-actions">
                    <button type="button" class="btn btn-outline" onclick="closeModal()">Cancel</button>
                    <button type="submit" class="btn btn-primary">Add Selected Songs</button>
                </div>
            </form>
        `);

        document.getElementById('batchAddSongsForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const ids = Array.from(document.querySelectorAll('input[name="batchSong"]:checked')).map((el) => Number(el.value));
            if (ids.length === 0) {
                showToast('Select at least one song.', 'error');
                return;
            }
            try {
                await VibeApi.addSongsBatchToPlaylist(playlistId, ids);
                closeModal();
                showToast(`Added ${ids.length} song(s) to "${detail.playlistName}"`, 'success');
                await VibeApp.reloadAllData();
                await this.render();
            } catch (err) {
                showToast(err.message, 'error');
            }
        });
    },

    openAddToPlaylistModal(songId) {
        const song = VibeApp.state.songs.find((s) => s.songId === songId);
        const playlists = VibeApp.state.playlists;
        if (!song) return;

        openModal(`Add "${song.title}" to Playlist`, `
            ${playlists.length === 0 ? `<p style="color:var(--text-muted);">Create a playlist first.</p>` : `
                <div class="track-list">
                    ${playlists.map((pl) => `
                        <div class="track-row">
                            <img src="${escapeHtml(pl.coverUrl || '/assets/covers/default-cover.svg')}" class="track-thumb" alt="">
                            <div class="track-info">
                                <div class="track-title">${escapeHtml(pl.playlistName)}</div>
                                <div class="track-sub">${pl.songCount} songs</div>
                            </div>
                            <button class="btn btn-sm btn-primary" onclick="VibePlaylists.addSingleSong(${pl.playlistId}, ${songId})">Add</button>
                        </div>
                    `).join('')}
                </div>
            `}
        `);
    },

    async addSingleSong(playlistId, songId) {
        try {
            await VibeApi.addSongToPlaylist(playlistId, songId);
            closeModal();
            showToast('Song added to playlist!', 'success');
            await VibeApp.reloadAllData();
            if (VibeApp.state.currentPage === 'playlists') {
                await this.render();
            }
        } catch (err) {
            showToast(err.message, 'error');
        }
    }
};
