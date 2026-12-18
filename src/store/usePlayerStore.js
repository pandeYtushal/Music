import { useToastStore } from './useToastStore.js';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  HISTORY_LIMIT, MAX_LIST_ITEMS, MAX_PLAYLISTS, MAX_PLAYLIST_SONGS,
  createPlaylistId,
  sanitizeLibrary,
  sanitizePlaylistName,
  sanitizeSong,
  sanitizeSongList,
} from '../utils/library.js';

const warn = message => useToastStore.getState().addToast(message, 'error');

function recordPlay(song, history) {
  return [
    { ...song, playedAt: Date.now() },
    ...history.filter(item => item.id !== song.id),
  ].slice(0, HISTORY_LIMIT);
}

export const usePlayerStore = create(
  persist(
    (set, get) => ({
      currentVideo: null,
      isPlaying: false,
      playlist: [],
      currentIndex: -1,
      favorites: [],
      recentlyPlayed: [],
      autoplay: true,
      shuffle: false,
      repeatMode: 'off',
      quality: '320kbps',
      eq:'flat',
      fade:0,
      setEq:eq=>set({eq}),
      setFade:fade=>set({fade}),
      playlists: [],
      isAddToPlaylistModalOpen: false,
      pendingSong: null,


      setCurrentVideo: (video, contextPlaylist = null) => {
        if (!video) {
          set({
            currentVideo: null,
            isPlaying: false,
            playlist: contextPlaylist || [],
            currentIndex: -1,
          });
          return;
        }

        const state = get();
        const cleanVideo = sanitizeSong(video);
        if (!cleanVideo) return;

        // Live queues are independent of saved playlist limits.
        const newPlaylist = contextPlaylist ? sanitizeSongList(contextPlaylist, Infinity) : [...state.playlist];
        let index = newPlaylist.findIndex(v => v.id === cleanVideo.id);
        if (index < 0) index = newPlaylist.push(cleanVideo) - 1;

        const newRecentlyPlayed = recordPlay(cleanVideo, state.recentlyPlayed);

        set({
          currentVideo: cleanVideo,
          isPlaying: true,
          playlist: newPlaylist,
          currentIndex: index,
          recentlyPlayed: newRecentlyPlayed,
        });
      },

      setIsPlaying: (isPlaying) => set({ isPlaying }),

      playNext: () => {
        const state = get();
        if (state.playlist.length === 0) return;

        let nextIndex = state.currentIndex + 1;
        if (state.shuffle && state.playlist.length > 1) {
          const availableIndexes = state.playlist
            .map((_, index) => index)
            .filter(index => index !== state.currentIndex);
          nextIndex = availableIndexes[Math.floor(Math.random() * availableIndexes.length)];
        } else if (nextIndex >= state.playlist.length && state.repeatMode === 'all') {
          nextIndex = 0;
        }

        if (nextIndex < 0 || nextIndex >= state.playlist.length) return;

        const nextVideo = state.playlist[nextIndex];
        const newRecentlyPlayed = recordPlay(nextVideo, state.recentlyPlayed);
        set({ currentVideo: nextVideo, currentIndex: nextIndex, isPlaying: true, recentlyPlayed: newRecentlyPlayed });
      },

      playPrevious: () => {
        const state = get();
        if (state.playlist.length === 0) return;

        let prevIndex = state.currentIndex - 1;
        if (prevIndex < 0 && state.repeatMode === 'all') {
          prevIndex = state.playlist.length - 1;
        }

        if (prevIndex < 0 || prevIndex >= state.playlist.length) return;

        const prevVideo = state.playlist[prevIndex];
        const newRecentlyPlayed = recordPlay(prevVideo, state.recentlyPlayed);
        set({ currentVideo: prevVideo, currentIndex: prevIndex, isPlaying: true, recentlyPlayed: newRecentlyPlayed });
      },

      addToQueue: (video) => {
        const cleanVideo = sanitizeSong(video);
        if (!cleanVideo?.id) return;
        const state = get();
        if (state.playlist.some(song => song.id === cleanVideo.id)) return;
        set({ playlist: [...state.playlist, cleanVideo] });
      },

      playNextInQueue: (video) => {
        const cleanVideo = sanitizeSong(video);
        if (!cleanVideo?.id) return;
        const state = get();
        if (state.currentVideo?.id === cleanVideo.id) return;
        const filteredQueue = state.playlist.filter(song => song.id !== cleanVideo.id);
        const insertIndex = filteredQueue.findIndex(s => s.id === state.currentVideo?.id) + 1;
        const nextQueue = [
          ...filteredQueue.slice(0, insertIndex),
          cleanVideo,
          ...filteredQueue.slice(insertIndex),
        ];
        set({
          playlist: nextQueue,
          currentIndex: state.currentVideo?.id
            ? nextQueue.findIndex(song => song.id === state.currentVideo.id)
            : state.currentIndex,
        });
      },

      removeFromQueue: (videoId, queueIndex) => {
        const state = get();
        const removeIndex = typeof queueIndex === 'number'
          ? queueIndex
          : state.playlist.findIndex(song => song.id === videoId);
        if (removeIndex < 0) return;

        const nextQueue = state.playlist.filter((_, index) => index !== removeIndex);
        const removedCurrent = removeIndex === state.currentIndex;
        let nextIndex = state.currentIndex;
        let nextCurrentVideo = state.currentVideo;

        if (removedCurrent) {
          nextIndex = Math.min(removeIndex, nextQueue.length - 1);
          nextCurrentVideo = nextQueue[nextIndex] || null;
        } else if (removeIndex < state.currentIndex) {
          nextIndex -= 1;
        }

        set({
          playlist: nextQueue,
          currentIndex: nextIndex,
          currentVideo: nextCurrentVideo,
          isPlaying: removedCurrent ? !!nextCurrentVideo : state.isPlaying,
        });
      },

      reorderQueue: (oldIndex, newIndex) => {
        const state = get();
        if (oldIndex < 0 || oldIndex >= state.playlist.length || newIndex < 0 || newIndex >= state.playlist.length) return;

        const nextQueue = [...state.playlist];
        const [movedItem] = nextQueue.splice(oldIndex, 1);
        nextQueue.splice(newIndex, 0, movedItem);

        let nextIndex = state.currentIndex;
        if (state.currentIndex === oldIndex) {
          nextIndex = newIndex;
        } else if (state.currentIndex > oldIndex && state.currentIndex <= newIndex) {
          nextIndex--;
        } else if (state.currentIndex < oldIndex && state.currentIndex >= newIndex) {
          nextIndex++;
        }

        set({ playlist: nextQueue, currentIndex: nextIndex });
      },

      clearQueue: () => {
        const state = get();
        if (!state.currentVideo) {
          set({ playlist: [], currentIndex: -1 });
          return;
        }

        set({
          playlist: [state.currentVideo],
          currentIndex: 0,
        });
      },

      toggleFavorite: (video) => {
        const cleanVideo = sanitizeSong(video);
        if (!cleanVideo) return;
        const state = get();
        const isFavorite = state.favorites.some(v => v.id === cleanVideo.id);
        if (isFavorite) {
          set({ favorites: state.favorites.filter(v => v.id !== cleanVideo.id) });
        } else {
          if (state.favorites.length >= MAX_LIST_ITEMS) return warn('Favorites full. Remove a track first.');
          set({ favorites: [cleanVideo, ...state.favorites] });
        }
      },

      clearRecentlyPlayed: () => set({ recentlyPlayed: [] }),

      toggleAutoplay: () => set((state) => ({ autoplay: !state.autoplay })),
      toggleShuffle: () => set((state) => ({ shuffle: !state.shuffle })),
      cycleRepeatMode: () => set((state) => ({
        repeatMode: state.repeatMode === 'off' ? 'all' : state.repeatMode === 'all' ? 'one' : 'off',
      })),
      setQuality: (quality) => set({ quality: sanitizeLibrary({ quality }).quality }),

      createPlaylist: (name) => {
        if (get().playlists.length >= MAX_PLAYLISTS) {
          warn('Playlist limit reached. Delete a playlist first.');
          return null;
        }
        const id = createPlaylistId();
        const newPlaylist = { id, name: sanitizePlaylistName(name), songs: [], image: null };
        set((state) => ({ playlists: [...state.playlists, newPlaylist] }));
        return id;
      },

      deletePlaylist: (id) => set((state) => ({
        playlists: state.playlists.filter(p => p.id !== id),
      })),

      renamePlaylist: (id, name) => set((state) => ({
        playlists: state.playlists.map(p => (p.id === id ? { ...p, name: sanitizePlaylistName(name) } : p)),
      })),

      addToPlaylist: (playlistId, video) => {
        const song = sanitizeSong(video);
        if (!song) return;
        if (get().playlists.find(p => p.id === playlistId)?.songs.length >= MAX_PLAYLIST_SONGS) {
          warn('Playlist full. Remove a track first.');
          return;
        }
        set((state) => ({
          playlists: state.playlists.map(p => {
            if (p.id !== playlistId || p.songs.some(s => s.id === song.id)) return p;
            return { ...p, songs: [...p.songs, song] };
          }),
        }));
      },

      removeFromPlaylist: (playlistId, videoId) => set((state) => ({
        playlists: state.playlists.map(p =>
          p.id === playlistId ? { ...p, songs: p.songs.filter(s => s.id !== videoId) } : p,
        ),
      })),

      openAddToPlaylistModal: (song) => set({ isAddToPlaylistModalOpen: true, pendingSong: song }),
      closeAddToPlaylistModal: () => set({ isAddToPlaylistModalOpen: false, pendingSong: null }),
    }),
    {
      name: 'melody-player-storage',
      version: 3,
      storage: createJSONStorage(() => ({
        getItem: key => window.localStorage.getItem(key),
        removeItem: key => window.localStorage.removeItem(key),
        setItem(key, value) {
          try { window.localStorage.setItem(key, value); }
          catch { warn('Storage full or unavailable. Changes are only in memory. Export your library in Settings.'); }
        },
      })),
      migrate: state => sanitizeLibrary(state),
      partialize: ({favorites, recentlyPlayed, playlists, autoplay, shuffle, repeatMode, quality, eq, fade}) =>
        ({favorites, recentlyPlayed, playlists, autoplay, shuffle, repeatMode, quality, eq, fade}),
    },
  ),
);
