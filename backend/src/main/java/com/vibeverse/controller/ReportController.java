package com.vibeverse.controller;

import com.vibeverse.model.User;
import com.vibeverse.report.MusicReportService;
import com.vibeverse.repository.UserRepository;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * REST Controller for database-driven Music Reports, Analytics, and Daily Goal settings.
 */
@RestController
@RequestMapping("/api")
public class ReportController {

    private final MusicReportService reportService;
    private final UserRepository userRepository;

    public ReportController(MusicReportService reportService, UserRepository userRepository) {
        this.reportService = reportService;
        this.userRepository = userRepository;
    }

    @GetMapping("/reports/overview")
    public Map<String, Object> getOverview() {
        return reportService.getOverviewReport();
    }

    @GetMapping("/reports/genres")
    public List<Map<String, Object>> getGenreReport() {
        return reportService.getGenreDistribution();
    }

    @GetMapping("/reports/weekly")
    public List<Map<String, Object>> getWeeklyReport() {
        return reportService.getWeeklyListeningActivity();
    }

    @GetMapping("/reports/top-songs")
    public List<Map<String, Object>> getTopSongs(@RequestParam(defaultValue = "8") int limit) {
        return reportService.getTopSongs(limit);
    }

    @GetMapping("/reports/top-artists")
    public List<Map<String, Object>> getTopArtists(@RequestParam(defaultValue = "6") int limit) {
        return reportService.getTopArtists(limit);
    }

    @PutMapping("/users/goal")
    public Map<String, Object> updateDailyGoal(@RequestBody Map<String, Integer> body) {
        Integer minutes = body != null ? body.get("dailyGoalMinutes") : null;
        if (minutes == null || minutes < 1 || minutes > 600) {
            throw new IllegalArgumentException("Daily goal must be between 1 and 600 minutes.");
        }
        User user = userRepository.findPrimaryUser()
                .orElseThrow(() -> new IllegalStateException("Primary user record not found."));
        userRepository.updateDailyGoal(user.getUserId(), minutes);
        return Map.of("dailyGoalMinutes", minutes, "message", "Daily listening goal updated to " + minutes + " minutes.");
    }
}
