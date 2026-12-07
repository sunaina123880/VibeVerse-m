package com.vibeverse.controller;

import com.vibeverse.enums.Genre;
import com.vibeverse.model.Playlist;
import com.vibeverse.model.Song;
import com.vibeverse.service.PlaylistService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * REST Controller for Playlist CRUD, song management, and Quick Mix generation.
 */
@RestController
@RequestMapping("/api/playlists")
public class PlaylistController {

    private final PlaylistService playlistService;

    public PlaylistController(PlaylistService playlistService) {
        this.playlistService = playlistService;
    }

    @GetMapping
    public List<Playlist> getAllPlaylists() {
        return playlistService.getAllPlaylists();
    }

    @GetMapping("/{id}")
    public Playlist getPlaylistDetails(@PathVariable int id) {
        return playlistService.getPlaylistDetails(id);
    }

    @PostMapping
    public ResponseEntity<Playlist> createPlaylist(@Valid @RequestBody Playlist playlist) {
        Playlist created = playlistService.createPlaylist(playlist);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public Playlist updatePlaylist(@PathVariable int id, @Valid @RequestBody Playlist playlist) {
        return playlistService.updatePlaylist(id, playlist);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, Object>> deletePlaylist(@PathVariable int id) {
        playlistService.deletePlaylist(id);
        return ResponseEntity.ok(Map.of("message", "Playlist deleted successfully", "playlistId", id));
    }

    @GetMapping("/{id}/songs")
    public List<Song> getPlaylistSongs(@PathVariable int id) {
        return playlistService.getPlaylistSongs(id);
    }

    @PostMapping("/{id}/songs/{songId}")
    public Playlist addSongToPlaylist(@PathVariable int id, @PathVariable int songId) {
        return playlistService.addSongToPlaylist(id, songId);
    }

    @PostMapping("/{id}/songs/batch")
    public Playlist addSongsBatch(@PathVariable int id, @RequestBody Map<String, List<Integer>> body) {
        List<Integer> songIds = body != null ? body.get("songIds") : List.of();
        return playlistService.addSongsBatch(id, songIds);
    }

    @DeleteMapping("/{id}/songs/{songId}")
    public Playlist removeSongFromPlaylist(@PathVariable int id, @PathVariable int songId) {
        return playlistService.removeSongFromPlaylist(id, songId);
    }

    @PostMapping("/quick-mix/{genre}")
    public ResponseEntity<Playlist> generateQuickMix(@PathVariable String genre) {
        Playlist created = playlistService.generateQuickMix(Genre.fromString(genre));
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }
}
