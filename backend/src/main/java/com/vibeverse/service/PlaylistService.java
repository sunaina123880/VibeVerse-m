package com.vibeverse.service;

import com.vibeverse.enums.Genre;
import com.vibeverse.exception.DuplicateResourceException;
import com.vibeverse.exception.ResourceNotFoundException;
import com.vibeverse.model.Playlist;
import com.vibeverse.model.Song;
import com.vibeverse.repository.PlaylistRepository;
import com.vibeverse.repository.SongRepository;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * Service layer for Playlist CRUD, song assignment, duplicate prevention, and Quick Mix generation.
 */
@Service
public class PlaylistService {

    private final PlaylistRepository playlistRepository;
    private final SongRepository songRepository;

    public PlaylistService(PlaylistRepository playlistRepository, SongRepository songRepository) {
        this.playlistRepository = playlistRepository;
        this.songRepository = songRepository;
    }

    public List<Playlist> getAllPlaylists() {
        return playlistRepository.findAll();
    }

    public Playlist getPlaylistDetails(int playlistId) {
        Playlist playlist = playlistRepository.findById(playlistId)
                .orElseThrow(() -> new ResourceNotFoundException("Playlist not found with id: " + playlistId));
        List<Song> songs = playlistRepository.findSongsByPlaylistId(playlistId);
        playlist.setSongs(songs);
        playlist.setSongCount(songs.size());
        playlist.setTotalDuration(songs.stream().mapToInt(Song::getDuration).sum());
        return playlist;
    }

    public List<Song> getPlaylistSongs(int playlistId) {
        ensurePlaylistExists(playlistId);
        return playlistRepository.findSongsByPlaylistId(playlistId);
    }

    public Playlist createPlaylist(Playlist playlist) {
        if (playlistRepository.existsByName(playlist.getPlaylistName(), null)) {
            throw new DuplicateResourceException("A playlist named '" + playlist.getPlaylistName().trim() + "' already exists.");
        }
        Playlist created = playlistRepository.create(playlist);
        if (playlist.getSongs() != null && !playlist.getSongs().isEmpty()) {
            for (Song song : playlist.getSongs()) {
                if (song != null && song.getSongId() != null
                        && songRepository.findById(song.getSongId()).isPresent()
                        && !playlistRepository.containsSong(created.getPlaylistId(), song.getSongId())) {
                    playlistRepository.addSong(created.getPlaylistId(), song.getSongId());
                }
            }
        }
        return getPlaylistDetails(created.getPlaylistId());
    }

    public Playlist updatePlaylist(int playlistId, Playlist playlist) {
        ensurePlaylistExists(playlistId);
        if (playlistRepository.existsByName(playlist.getPlaylistName(), playlistId)) {
            throw new DuplicateResourceException("Another playlist named '" + playlist.getPlaylistName().trim() + "' already exists.");
        }
        playlistRepository.update(playlistId, playlist);
        return getPlaylistDetails(playlistId);
    }

    public void deletePlaylist(int playlistId) {
        if (!playlistRepository.delete(playlistId)) {
            throw new ResourceNotFoundException("Playlist not found with id: " + playlistId);
        }
    }

    public Playlist addSongToPlaylist(int playlistId, int songId) {
        ensurePlaylistExists(playlistId);
        songRepository.findById(songId)
                .orElseThrow(() -> new ResourceNotFoundException("Song not found with id: " + songId));

        if (playlistRepository.containsSong(playlistId, songId)) {
            throw new DuplicateResourceException("This song is already in the playlist.");
        }
        playlistRepository.addSong(playlistId, songId);
        return getPlaylistDetails(playlistId);
    }

    public Playlist addSongsBatch(int playlistId, List<Integer> songIds) {
        ensurePlaylistExists(playlistId);
        if (songIds == null || songIds.isEmpty()) {
            throw new IllegalArgumentException("Select at least one song to add.");
        }
        for (Integer songId : songIds) {
            if (songId != null && songRepository.findById(songId).isPresent()
                    && !playlistRepository.containsSong(playlistId, songId)) {
                playlistRepository.addSong(playlistId, songId);
            }
        }
        return getPlaylistDetails(playlistId);
    }

    public Playlist removeSongFromPlaylist(int playlistId, int songId) {
        ensurePlaylistExists(playlistId);
        if (!playlistRepository.removeSong(playlistId, songId)) {
            throw new ResourceNotFoundException("Song " + songId + " is not in playlist " + playlistId);
        }
        return getPlaylistDetails(playlistId);
    }

    /**
     * Innovative Feature: Quick Mix Generator creates a curated playlist from all songs of a Genre.
     */
    public Playlist generateQuickMix(Genre genre) {
        List<Song> genreSongs = songRepository.findByGenre(genre);
        if (genreSongs.isEmpty()) {
            throw new ResourceNotFoundException("No songs available for genre: " + genre.getDisplayName());
        }
        String baseName = genre.getDisplayName() + " Quick Mix";
        String candidateName = baseName;
        int suffix = 2;
        while (playlistRepository.existsByName(candidateName, null)) {
            candidateName = baseName + " #" + suffix++;
        }

        Playlist mix = new Playlist();
        mix.setPlaylistName(candidateName);
        mix.setDescription("Auto-generated VibeVerse Quick Mix featuring top " + genre.getDisplayName() + " tracks.");
        mix.setCoverUrl(genreSongs.get(0).getCoverUrl());

        Playlist created = playlistRepository.create(mix);
        for (Song song : genreSongs) {
            playlistRepository.addSong(created.getPlaylistId(), song.getSongId());
        }
        return getPlaylistDetails(created.getPlaylistId());
    }

    private void ensurePlaylistExists(int playlistId) {
        playlistRepository.findById(playlistId)
                .orElseThrow(() -> new ResourceNotFoundException("Playlist not found with id: " + playlistId));
    }
}
