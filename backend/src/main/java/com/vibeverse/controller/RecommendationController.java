package com.vibeverse.controller;

import com.vibeverse.model.RecommendationItem;
import com.vibeverse.service.RecommendationService;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * REST Controller for Recommendations and About Project metadata.
 */
@RestController
@RequestMapping("/api")
public class RecommendationController {

    private final RecommendationService recommendationService;

    public RecommendationController(RecommendationService recommendationService) {
        this.recommendationService = recommendationService;
    }

    @GetMapping("/recommendations")
    public List<RecommendationItem> getRecommendations() {
        return recommendationService.getPersonalizedRecommendations();
    }

    @GetMapping("/recommendations/mood/{mood}")
    public List<RecommendationItem> getMoodRecommendations(@PathVariable String mood) {
        return recommendationService.getMoodRecommendations(mood);
    }

    @GetMapping("/about")
    public Map<String, Object> getAboutInfo() {
        Map<String, Object> about = new LinkedHashMap<>();
        about.put("projectName", "VibeVerse – Music Playlist Management System");
        about.put("tagline", "Your Music. Your Mood. Your Universe.");
        about.put("projectType", "Computer Science Engineering Java Mini Project");
        about.put("technologies", List.of("Java 17+", "Spring Boot 3", "Spring JDBC", "MySQL", "HTML5", "CSS3", "Vanilla JavaScript", "Chart.js"));
        about.put("architectureFlow", List.of("Frontend (HTML/CSS/JS + Audio API)", "REST Controller (@RestController)", "Service Layer (@Service)", "Repository / JDBC DAO", "MySQL Database (vibeverse_db)"));
        about.put("javaConcepts", List.of(
                Map.of(
                        "concept", "Enumeration",
                        "file", "backend/src/main/java/com/vibeverse/enums/Genre.java",
                        "summary", "Defines POP, ROCK, CLASSICAL, JAZZ, HIPHOP, and KPOP as type-safe enum constants mapped directly to/from MySQL and served to UI filters."
                ),
                Map.of(
                        "concept", "Inheritance & Runtime Polymorphism",
                        "file", "backend/src/main/java/com/vibeverse/player/MusicPlayer.java, AudioPlayer.java, PremiumPlayer.java",
                        "summary", "MusicPlayer defines playSong(), pauseSong(), nextSong(), previousSong(), and displayPlayerInfo(), overridden by AudioPlayer and PremiumPlayer and dispatched dynamically through a MusicPlayer reference."
                ),
                Map.of(
                        "concept", "Stack (LIFO Playback History)",
                        "file", "backend/src/main/java/com/vibeverse/history/PlaybackHistory.java",
                        "summary", "Uses java.util.Stack<Song> with pushSong(), popSong(), peekLastPlayed(), getPlaybackHistory(), and isEmpty() to power Undo Last Played and restore history from MySQL on startup."
                ),
                Map.of(
                        "concept", "Data Reporting & JDBC Analytics",
                        "file", "backend/src/main/java/com/vibeverse/report/MusicReportService.java",
                        "summary", "Executes live MySQL aggregation queries via JdbcTemplate for song plays, genre distribution, weekly activity, listening streak, and dynamic insights."
                )
        ));
        return about;
    }
}
