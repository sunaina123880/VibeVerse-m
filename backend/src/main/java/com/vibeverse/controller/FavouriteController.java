package com.vibeverse.controller;

import com.vibeverse.model.Song;
import com.vibeverse.service.FavouriteService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * REST Controller for persistent Favourite songs.
 */
@RestController
@RequestMapping("/api/favourites")
public class FavouriteController {

    private final FavouriteService favouriteService;

    public FavouriteController(FavouriteService favouriteService) {
        this.favouriteService = favouriteService;
    }

    @GetMapping
    public List<Song> getFavourites(@RequestParam(required = false, defaultValue = "") String q) {
        return favouriteService.getAllFavourites(q);
    }

    @PostMapping("/{songId}")
    public Song addFavourite(@PathVariable int songId) {
        return favouriteService.addFavourite(songId);
    }

    @DeleteMapping("/{songId}")
    public ResponseEntity<Map<String, Object>> removeFavourite(@PathVariable int songId) {
        favouriteService.removeFavourite(songId);
        return ResponseEntity.ok(Map.of("message", "Removed from favourites", "songId", songId));
    }
}
