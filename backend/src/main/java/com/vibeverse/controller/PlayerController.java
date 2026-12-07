package com.vibeverse.controller;

import com.vibeverse.service.PlayerService;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * REST Controller for music playback, runtime polymorphic player mode switching,
 * and Stack-based playback history management.
 */
@RestController
@RequestMapping("/api/player")
public class PlayerController {

    private final PlayerService playerService;

    public PlayerController(PlayerService playerService) {
        this.playerService = playerService;
    }

    @PostMapping("/play/{songId}")
    public Map<String, Object> playSong(@PathVariable int songId) {
        return playerService.playSong(songId);
    }

    @PostMapping("/pause")
    public Map<String, Object> pauseSong() {
        return playerService.pauseSong();
    }

    @PostMapping("/next")
    public Map<String, Object> nextSong() {
        return playerService.nextSong();
    }

    @PostMapping("/previous")
    public Map<String, Object> previousSong() {
        return playerService.previousSong();
    }

    @PostMapping("/mode")
    public Map<String, Object> switchMode(@RequestBody Map<String, String> body) {
        String mode = body != null ? body.get("mode") : "STANDARD";
        return playerService.switchPlayerMode(mode);
    }

    @GetMapping("/current")
    public Map<String, Object> getCurrentPlayerState() {
        return playerService.getCurrentState();
    }

    @GetMapping("/history")
    public Map<String, Object> getPlaybackHistory() {
        return playerService.getHistoryData();
    }

    @DeleteMapping("/history/last")
    public Map<String, Object> undoLastPlayed() {
        return playerService.undoLastPlayed();
    }
}
