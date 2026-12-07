package com.vibeverse.controller;

import com.vibeverse.enums.Genre;
import com.vibeverse.model.Song;
import com.vibeverse.service.SongService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * REST Controller for Songs and Genre enumeration endpoints.
 */
@RestController
@RequestMapping("/api")
public class SongController {

    private final SongService songService;

    public SongController(SongService songService) {
        this.songService = songService;
    }

    @GetMapping("/songs")
    public List<Song> getAllSongs(@RequestParam(required = false, defaultValue = "") String sort) {
        return songService.getAllSongs(sort);
    }

    @GetMapping("/songs/{id}")
    public Song getSongById(@PathVariable int id) {
        return songService.getSongById(id);
    }

    @GetMapping("/songs/search")
    public List<Song> searchSongs(@RequestParam(required = false, defaultValue = "") String q) {
        return songService.searchSongs(q);
    }

    @GetMapping("/songs/genre/{genre}")
    public List<Song> getSongsByGenre(@PathVariable String genre) {
        Genre parsed = Genre.fromString(genre);
        return songService.getSongsByGenre(parsed);
    }

    @GetMapping("/songs/mood/{mood}")
    public List<Song> getSongsByMood(@PathVariable String mood) {
        return songService.getSongsByMood(mood);
    }

    @GetMapping("/songs/surprise")
    public Song getSurpriseSong() {
        return songService.getRandomSong();
    }

    @PostMapping("/songs")
    public ResponseEntity<Song> createSong(@Valid @RequestBody Song song) {
        Song created = songService.createSong(song);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/songs/{id}")
    public Song updateSong(@PathVariable int id, @Valid @RequestBody Song song) {
        return songService.updateSong(id, song);
    }

    @DeleteMapping("/songs/{id}")
    public ResponseEntity<Map<String, Object>> deleteSong(@PathVariable int id) {
        songService.deleteSong(id);
        return ResponseEntity.ok(Map.of("message", "Song deleted successfully", "songId", id));
    }

    /**
     * Returns all values from the Java Genre enum for populating dropdowns and filters.
     */
    @GetMapping("/genres")
    public List<Map<String, String>> getGenres() {
        return Arrays.stream(Genre.values())
                .map(g -> {
                    Map<String, String> item = new LinkedHashMap<>();
                    item.put("name", g.name());
                    item.put("displayName", g.getDisplayName());
                    item.put("accentColor", g.getAccentColor());
                    item.put("description", g.getDescription());
                    return item;
                })
                .toList();
    }
}
