package com.vibeverse.service;

import com.vibeverse.exception.ResourceNotFoundException;
import com.vibeverse.model.Song;
import com.vibeverse.repository.FavouriteRepository;
import com.vibeverse.repository.SongRepository;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * Service layer for managing persistent Favourite songs.
 */
@Service
public class FavouriteService {

    private final FavouriteRepository favouriteRepository;
    private final SongRepository songRepository;

    public FavouriteService(FavouriteRepository favouriteRepository, SongRepository songRepository) {
        this.favouriteRepository = favouriteRepository;
        this.songRepository = songRepository;
    }

    public List<Song> getAllFavourites(String query) {
        List<Song> favourites = favouriteRepository.findAll();
        if (query == null || query.isBlank()) {
            return favourites;
        }
        String q = query.trim().toLowerCase();
        return favourites.stream()
                .filter(s -> s.getTitle().toLowerCase().contains(q)
                        || s.getArtist().toLowerCase().contains(q)
                        || s.getAlbum().toLowerCase().contains(q)
                        || s.getMood().toLowerCase().contains(q))
                .toList();
    }

    public Song addFavourite(int songId) {
        songRepository.findById(songId)
                .orElseThrow(() -> new ResourceNotFoundException("Song not found with id: " + songId));
        favouriteRepository.add(songId);
        return songRepository.findById(songId).orElseThrow();
    }

    public void removeFavourite(int songId) {
        songRepository.findById(songId)
                .orElseThrow(() -> new ResourceNotFoundException("Song not found with id: " + songId));
        favouriteRepository.remove(songId);
    }
}
