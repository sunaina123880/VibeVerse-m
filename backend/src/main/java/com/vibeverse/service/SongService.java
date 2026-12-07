package com.vibeverse.service;

import com.vibeverse.enums.Genre;
import com.vibeverse.exception.ResourceNotFoundException;
import com.vibeverse.model.Song;
import com.vibeverse.repository.SongRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Random;

/**
 * Service layer for Song management, validation, search, and Genre enum filtering.
 */
@Service
public class SongService {

    private final SongRepository songRepository;
    private final Random random = new Random();

    public SongService(SongRepository songRepository) {
        this.songRepository = songRepository;
    }

    public List<Song> getAllSongs(String sortBy) {
        return songRepository.findAll(sortBy);
    }

    public Song getSongById(int songId) {
        return songRepository.findById(songId)
                .orElseThrow(() -> new ResourceNotFoundException("Song not found with id: " + songId));
    }

    public List<Song> searchSongs(String query) {
        if (query == null || query.isBlank()) {
            return songRepository.findAll("popular");
        }
        return songRepository.search(query);
    }

    public List<Song> getSongsByGenre(Genre genre) {
        return songRepository.findByGenre(genre);
    }

    public List<Song> getSongsByMood(String mood) {
        return songRepository.findByMood(mood);
    }

    public Song createSong(Song song) {
        if (song.getPlayCount() == null) {
            song.setPlayCount(0);
        }
        return songRepository.create(song);
    }

    public Song updateSong(int songId, Song song) {
        return songRepository.update(songId, song)
                .orElseThrow(() -> new ResourceNotFoundException("Cannot update. Song not found with id: " + songId));
    }

    public void deleteSong(int songId) {
        boolean deleted = songRepository.delete(songId);
        if (!deleted) {
            throw new ResourceNotFoundException("Cannot delete. Song not found with id: " + songId);
        }
    }

    public Song getRandomSong() {
        List<Song> songs = songRepository.findAll("");
        if (songs.isEmpty()) {
            throw new ResourceNotFoundException("No songs available in the library.");
        }
        return songs.get(random.nextInt(songs.size()));
    }
}
