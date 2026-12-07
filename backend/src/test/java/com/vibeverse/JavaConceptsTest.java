package com.vibeverse;

import com.vibeverse.enums.Genre;
import com.vibeverse.history.PlaybackHistory;
import com.vibeverse.model.Song;
import com.vibeverse.player.AudioPlayer;
import com.vibeverse.player.MusicPlayer;
import com.vibeverse.player.PremiumPlayer;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class JavaConceptsTest {

    @Test
    void testGenreEnumValuesAndParsing() {
        assertEquals(6, Genre.values().length);
        assertEquals(Genre.POP, Genre.fromString("pop"));
        assertEquals(Genre.HIPHOP, Genre.fromString("Hip-Hop"));
        assertEquals(Genre.KPOP, Genre.fromString("KPOP"));
        assertThrows(IllegalArgumentException.class, () -> Genre.fromString("UNKNOWN"));
    }

    @Test
    void testRuntimePolymorphismAcrossMusicPlayers() {
        Song sample = new Song();
        sample.setSongId(1);
        sample.setTitle("Neon Horizon");
        sample.setArtist("Aria Nova");
        sample.setGenre(Genre.POP);
        sample.setDuration(24);

        MusicPlayer player;

        player = new AudioPlayer();
        player.setCurrentSong(sample);
        String standardMsg = player.playSong();
        Map<String, Object> standardInfo = player.displayPlayerInfo();
        assertTrue(standardMsg.contains("AudioPlayer"));
        assertEquals("STANDARD", standardInfo.get("mode"));
        assertEquals(false, standardInfo.get("spatialAudio"));

        player = new PremiumPlayer();
        player.setCurrentSong(sample);
        String premiumMsg = player.playSong();
        Map<String, Object> premiumInfo = player.displayPlayerInfo();
        assertTrue(premiumMsg.contains("PremiumPlayer"));
        assertEquals("PREMIUM", premiumInfo.get("mode"));
        assertEquals(true, premiumInfo.get("spatialAudio"));
    }

    @Test
    void testPlaybackHistoryStackBehavior() {
        PlaybackHistory history = new PlaybackHistory();
        assertTrue(history.isEmpty());
        assertNull(history.popSong());

        Song first = new Song();
        first.setSongId(1);
        first.setTitle("First Track");

        Song second = new Song();
        second.setSongId(2);
        second.setTitle("Second Track");

        history.pushSong(first);
        history.pushSong(second);

        assertFalse(history.isEmpty());
        assertEquals(2, history.size());
        assertEquals("Second Track", history.peekLastPlayed().getTitle());

        List<Song> recentFirst = history.getPlaybackHistory();
        assertEquals(List.of("Second Track", "First Track"),
                recentFirst.stream().map(Song::getTitle).toList());

        Song popped = history.popSong();
        assertNotNull(popped);
        assertEquals("Second Track", popped.getTitle());
        assertEquals("First Track", history.peekLastPlayed().getTitle());
        assertEquals(1, history.size());
    }
}
