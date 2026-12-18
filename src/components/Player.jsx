import {applyPreset,fadeLevels} from '../utils/audioEffects';
import { useState, useEffect, useRef, useCallback, lazy, Suspense } from 'react';
import { usePlayerStore } from '../store/usePlayerStore';
import { useToast } from '../store/useToastStore';
import { cleanText } from '../utils/text';
import { searchSongs } from '../api/saavn';
import { pickAudioUrl, pickImageUrl, isYouTubeId } from '../utils/media';
import {tracker,useListening} from '../store/listening';
import {rankTracks,taste} from '../utils/radio';
import { ytPlayer, YT_STATE } from '../utils/youtube-player';

// Sub-components
import MiniPlayer from './player/MiniPlayer';
import DesktopPlayerBar from './player/DesktopPlayerBar';
import ArtworkAtmosphere from './ArtworkAtmosphere';

const FullScreenPlayer = lazy(() => import('./player/FullScreenPlayer'));


// ── Check if user is typing in any text input/editable element ──
const isInputFieldActive = () => {
  const activeEl = document.activeElement;
  if (!activeEl) return false;
  const tagName = activeEl.tagName.toUpperCase();
  return (
    tagName === 'INPUT' ||
    tagName === 'TEXTAREA' || tagName === 'SELECT' ||
    activeEl.isContentEditable ||
    activeEl.getAttribute('role') === 'textbox'
  );
};

const Player = () => {
  const {
    currentVideo, isPlaying, setIsPlaying, playNext, playPrevious,
    playlist, favorites, toggleFavorite, autoplay, quality, eq, fade,
    shuffle, repeatMode, toggleShuffle, cycleRepeatMode,
    openAddToPlaylistModal, setCurrentVideo, currentIndex,
    removeFromQueue, clearQueue, reorderQueue,
  } = usePlayerStore();

  const toast = useToast();
  const languages = useListening(s=>s.languages);
  const hidden = useListening(s=>s.hidden);
  useEffect(()=>{
    const flush=()=>tracker.flush();
    window.addEventListener('pagehide',flush);
    return ()=>{ window.removeEventListener('pagehide',flush); tracker.finish('switch'); };
  },[]);
  useEffect(()=>{ if(!isPlaying) tracker.flush(); },[isPlaying]);

  // ── Audio state ──
  const [played, setPlayed] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [duration, setDuration] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [recommendedSongs, setRecommendedSongs] = useState([]);
  const [shouldPrefetch, setShouldPrefetch] = useState(false);
  const [prevVideoId, setPrevVideoId] = useState(currentVideo?.id);
  if (currentVideo?.id !== prevVideoId) {
    setPrevVideoId(currentVideo?.id);
    setPlayed(0);
    setDuration(0);
    setRecommendedSongs([]);
    setShouldPrefetch(false);
  }

  // ── Refs ──
  const audioRef = useRef(null);
  const overlap=useRef(null);
  const handoff=useRef(null);
  const resumePoint=useRef(null);
  const bindAudio=useCallback(node=>{
    const previous=audioRef.current;
    if(previous && previous.currentTime>0 && !previous.ended){
      resumePoint.current={id:previous.dataset.track,time:previous.currentTime};
    }
    audioRef.current=node;
  },[]);
  const [blockedUrl,setBlockedUrl]=useState(null);

  // ── Derived values ──
  const audioUrl = pickAudioUrl(currentVideo?.downloadUrl, quality);
  const effects=eq!=='flat' && typeof AudioContext!=='undefined' && blockedUrl!==audioUrl;
  const imageUrl = pickImageUrl(currentVideo?.image);
  const title = cleanText(currentVideo?.name, 'Unknown');
  const artist = cleanText(currentVideo?.primaryArtists || currentVideo?.label, 'Unknown Artist');
  const isFav = favorites.some((v) => v.id === currentVideo?.id);

  // isYTSource: song has no Saavn stream URL but ID looks like a YouTube video ID
  const isYTSource = !audioUrl && isYouTubeId(currentVideo?.id);

  // ── YouTube player refs ──
  const ytPlayerRef = useRef(null);       // tracks the current YT video ID loaded
  const ytDurationRef = useRef(0);        // caches YT duration to avoid repeated IPC calls

  // ── Next handler (with recommendation fallback) ──
  const handleNext = useCallback(() => {
    tracker.finish('next');
    if (shuffle && playlist.length > 1) playNext();
    else if (currentIndex < playlist.length - 1) playNext();
    else if (repeatMode === 'all' && playlist.length > 0) playNext();
    else if (autoplay && recommendedSongs.length > 0) {
      const available=recommendedSongs.filter(s=>!hidden.includes(s.id) && !playlist.some(p=>p.id===s.id));
      if(!available.length) return setIsPlaying(false);
      const nextRecommendation = shuffle
        ? available[Math.floor(Math.random() * available.length)]
        : available[0];
      setCurrentVideo(nextRecommendation, [...playlist.slice(-84), ...available]);
    } else setIsPlaying(false);
  }, [hidden, autoplay, setIsPlaying, shuffle, playlist, currentIndex, repeatMode, recommendedSongs, playNext, setCurrentVideo]);

  // ── Audio ended handler ──
  const handleEnded = useCallback(() => {
    if(overlap.current){
      handoff.current={url:overlap.current.src,time:overlap.current.currentTime};
      overlap.current.pause();
      overlap.current=null;
    }
    tracker.finish('complete');
    if (repeatMode === 'one' || (repeatMode === 'all' && playlist.length===1)) {
      if (isYTSource) {
        ytPlayer.seekTo(0);
        ytPlayer.resume();
      } else if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(console.error);
      }
      return;
    }
    handleNext();
  }, [repeatMode, isYTSource, playlist.length, handleNext]);

  // ── YouTube Engine Callbacks (Ref to avoid stale closures) ──
  const ytCallbacks = useRef({ setIsPlaying, setDuration, setPlayed, setShouldPrefetch, handleEnded });
  useEffect(() => {
    ytCallbacks.current = { setIsPlaying, setDuration, setPlayed, setShouldPrefetch, handleEnded };
  }, [setIsPlaying, setDuration, setPlayed, setShouldPrefetch, handleEnded]);

  // ── Init YouTube IFrame API on mount ──────────────────────────
  // Pre-load the YT IFrame API eagerly (no callbacks yet) so the script
  // is already fetched and the player is warm before any YT song plays.
  useEffect(() => {
    ytPlayer.init({
      onStateChange: (state) => {
        if (!ytPlayerRef.current) return;
        if (state === YT_STATE.PLAYING) {
          ytCallbacks.current.setIsPlaying(true);
          // capture duration once we know it
          const dur = ytPlayer.getDuration();
          if (dur > 0) {
            ytDurationRef.current = dur;
            ytCallbacks.current.setDuration(dur);
          }
        } else if (state === YT_STATE.PAUSED) {
          ytCallbacks.current.setIsPlaying(false);
        } else if (state === YT_STATE.ENDED) {
          ytCallbacks.current.handleEnded();
        }
      },
      onProgress: ({ current, total }) => {
        const song=usePlayerStore.getState().currentVideo;
        if (!song || song.id!==ytPlayerRef.current) return;
        tracker.progress(song,current);
        if (total > 0) {
          if (ytDurationRef.current !== total) {
            ytDurationRef.current = total;
            ytCallbacks.current.setDuration(total);
          }
          ytCallbacks.current.setPlayed(current / total);
          // trigger prefetch near end
          if (total - current < 20 || current / total > 0.85) {
            ytCallbacks.current.setShouldPrefetch(true);
          } else if (current / total < 0.80) {
            ytCallbacks.current.setShouldPrefetch(false);
          }
        }
      },
      onError: () => {
        if (!ytPlayerRef.current) return;
        tracker.finish('error');
        ytCallbacks.current.setIsPlaying(false);
        toast('Track unavailable. Try the next song.', 'error');
      },
    });
    // Cleanup on unmount
    return () => ytPlayer.destroy();
  }, [toast]);

  // ── Load YouTube video when current song changes (YT source) ──
  useEffect(() => {
    if (!isYTSource || !currentVideo?.id) {
      // Switching AWAY from a YT source — stop the YT player so its ENDED
      // event doesn't fire later and trigger an unexpected handleNext()
      ytPlayerRef.current=null;
      ytPlayer.stop();
      return;
    }
    // Only reload if the video actually changed
    if (ytPlayerRef.current === currentVideo.id) return;
    ytPlayerRef.current = currentVideo.id;
    ytDurationRef.current = 0;
    setPlayed(0);
    setDuration(0);
    // Always autoplay on song change — the store always sets isPlaying=true on setCurrentVideo
    ytPlayer.play(currentVideo.id);
  }, [currentVideo?.id, isYTSource]);

  useEffect(()=>{
    const audio=audioRef.current;
    if(!audio || !effects) return;
    try {applyPreset(audio,eq);}
    catch {queueMicrotask(()=>{if(audioRef.current===audio) setBlockedUrl(audioUrl);});toast('Equalizer unavailable for this track.');}
  },[audioUrl,eq,effects,toast]);

  // ── Sync play/pause with isPlaying state ──
  useEffect(() => {
    if (isYTSource) {
      // YouTube engine
      if (isPlaying) {
        ytPlayer.resume();
      } else {
        ytPlayer.pause();
      }
      return;
    }
    // Saavn <audio> engine
    if (!audioRef.current) return;
    if (isPlaying) {
      const audio=audioRef.current;
      audio.play().catch(error=>{
        if(effects && error.name==='NotSupportedError') return;
        if (audioRef.current!==audio || error.name==='AbortError') return;
        setIsPlaying(false);
        toast(error.name==='NotAllowedError'?'Press Play to start':'Could not play this track', 'error');
      });
    } else {
      audioRef.current.pause();
    }
  }, [isPlaying, isYTSource, audioUrl, effects, setIsPlaying, toast]);

  // ── Sync volume and mute ──
  useEffect(() => {
    if (isYTSource) {
      if (isMuted) {
        ytPlayer.mute();
      } else {
        ytPlayer.unMute();
        ytPlayer.setVolume(Math.round(volume * 100));
      }
      return;
    }
    if (!audioRef.current) return;
    audioRef.current.volume = isMuted ? 0 : volume;
  }, [volume, isMuted, isYTSource, audioUrl, effects]);


  // ── Helper to determine the next song to prefetch ──
  const getNextSong = useCallback(() => {
    if (repeatMode === 'one') {
      return currentVideo;
    }
    if (shuffle && playlist.length > 1) return null;
    if (currentIndex < playlist.length - 1) {
      return playlist[currentIndex + 1];
    }
    if (repeatMode === 'all' && playlist.length > 0) {
      return playlist[0];
    }
    if (autoplay && recommendedSongs.length > 0) {
      return recommendedSongs[0];
    }
    return null;
  }, [autoplay, currentVideo, repeatMode, shuffle, playlist, currentIndex, recommendedSongs]);

  const nextSong = getNextSong();

  const nextUrl=pickAudioUrl(nextSong?.downloadUrl,quality);
  const prefetchRef=useRef(null);
  useEffect(()=>{
    if(!shouldPrefetch || !nextUrl || nextUrl===audioUrl || navigator.connection?.saveData) return;
    const audio=new Audio();
    audio.preload='auto';
    audio.volume=0;
    audio.src=nextUrl;
    prefetchRef.current=audio;
    return ()=>{
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      prefetchRef.current=null;
      overlap.current=null;
    };
  },[audioUrl,nextUrl,shouldPrefetch]);

  const cancelFade=useCallback(()=>{
    const other=overlap.current;
    if(other){
      other.pause();
      other.currentTime=0;
      overlap.current=null;
    }
    if(audioRef.current) audioRef.current.volume=isMuted?0:volume;
  },[isMuted,volume]);
  useEffect(()=>{
    if(!isPlaying || !fade || !nextUrl || !shouldPrefetch || !overlap.current) cancelFade();
    if(overlap.current) overlap.current.muted=isMuted;
  },[isPlaying,fade,nextUrl,shouldPrefetch,cancelFade,isMuted]);

  function blend(audio,remaining){
    const other=prefetchRef.current;
    if(!fade || !isPlaying || shuffle || !other || other.readyState<3 ||
       remaining>fade || remaining<=0 || audio.duration<fade*2 || other.duration<fade*2) return;
    if(!overlap.current){
      overlap.current=other;
      other.muted=isMuted;
      other.play().catch(()=>{if(overlap.current===other) cancelFade();});
    }
    if(!other.paused) [audio.volume,other.volume]=fadeLevels(remaining,fade,isMuted?0:volume);
  }

  // ── Seek / volume drag logic ──
  const seek = useCallback((pct) => {
    cancelFade();
    tracker.seek();
    setPlayed(pct);
    if (isYTSource) {
      const dur = ytDurationRef.current || ytPlayer.getDuration();
      if (dur > 0) ytPlayer.seekTo(pct * dur);
    } else if (audioRef.current && !isNaN(audioRef.current.duration)) {
      audioRef.current.currentTime = pct * audioRef.current.duration;
    }
  }, [isYTSource,cancelFade]);

  // ── Global Keyboard Shortcuts ──
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || isInputFieldActive() || document.querySelector('dialog[open]')) return;

      switch (e.code) {
        case 'Space':
          e.preventDefault();
          setIsPlaying(!isPlaying);
          break;
        case 'ArrowLeft':
        case 'ArrowRight':
          e.preventDefault();
          if(duration>0) seek(Math.max(0,Math.min(1,played+(e.code==='ArrowLeft'?-5:5)/duration)));
          break;
        case 'ArrowUp':
          e.preventDefault();
          {
            const newVol = Math.min(1, volume + 0.05);
            setVolume(newVol);
            toast(`Volume: ${Math.round(newVol * 100)}%`);
          }
          break;
        case 'ArrowDown':
          e.preventDefault();
          {
            const newVol = Math.max(0, volume - 0.05);
            setVolume(newVol);
            toast(`Volume: ${Math.round(newVol * 100)}%`);
          }
          break;
        case 'KeyM':
          e.preventDefault();
          {
            const nextMuted = !isMuted;
            setIsMuted(nextMuted);
            toast(nextMuted ? 'Muted 🔇' : 'Unmuted 🔊');
          }
          break;
        case 'KeyN':
          e.preventDefault();
          handleNext();
          toast('Next Track ⏭️');
          break;
        case 'KeyP':
          e.preventDefault();
          playPrevious();
          toast('Previous Track ⏮️');
          break;
        case 'KeyS':
          e.preventDefault();
          toggleShuffle();
          toast(`Shuffle: ${!shuffle ? 'On 🔀' : 'Off ➡️'}`);
          break;
        case 'KeyR': {
          e.preventDefault();
          cycleRepeatMode();
          const modes = { off: 'All 🔁', all: 'One 🔂', one: 'Off ➡️' };
          toast(`Repeat: ${modes[repeatMode] || repeatMode}`);
          break;
        }
        case 'KeyF':
          e.preventDefault();
          if (currentVideo) {
            setIsExpanded((expanded) => !expanded);
            toast(isExpanded ? 'Compact player' : 'Full-screen player');
          }
          break;
        case 'Escape':
          if (isExpanded) {
            e.preventDefault();
            setIsExpanded(false);
          }
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isPlaying,
    setIsPlaying,
    duration, played, seek,
    handleNext,
    playPrevious,
    toggleShuffle,
    shuffle,
    cycleRepeatMode,
    repeatMode,
    currentVideo,
    isExpanded,
    toast,
    volume,
    isMuted,
  ]);

  useEffect(()=>{
    if(!autoplay || !currentVideo || currentIndex < playlist.length-2) return;
    const controller=new AbortController();
    const timer=setTimeout(async ()=>{
      const profile={current:currentVideo,queue:playlist,favorites,languages,hidden,
        sessions:useListening.getState().sessions};
      const {choices,top}=taste(profile);
      const artist=currentVideo.primaryArtists?.split(',')[0];
      const queries=[artist+' songs',top ? top+' hits' : choices[0]+' hits',
        choices[0]+' new music', (choices[1]||choices[0])+' indie'];
      const groups=await Promise.all([...new Set(queries)].map(q=>
        searchSongs(q,{limit:12,signal:controller.signal}).catch(()=>[])));
      if(!controller.signal.aborted) setRecommendedSongs(rankTracks(groups,profile,16));
    },1200);
    return ()=>{clearTimeout(timer);controller.abort();};
  },[autoplay,currentVideo,currentIndex,playlist,favorites,languages,hidden]);

  // ── Media Session API ──
  useEffect(() => {
    if (!('mediaSession' in navigator) || !currentVideo) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title,
      artist,
      album: currentVideo?.album?.name || '',
      artwork: imageUrl ? [{ src: imageUrl, sizes: '512x512', type: 'image/jpeg' }] : [],
    });
    navigator.mediaSession.setActionHandler('play', () => setIsPlaying(true));
    navigator.mediaSession.setActionHandler('pause', () => setIsPlaying(false));
    navigator.mediaSession.setActionHandler('previoustrack', () => playPrevious());
    navigator.mediaSession.setActionHandler('nexttrack', handleNext);
    return () => {
      ['play', 'pause', 'previoustrack', 'nexttrack'].forEach((action) =>
        navigator.mediaSession.setActionHandler(action, null),
      );
    };
  }, [currentVideo, title, artist, imageUrl, handleNext, playPrevious, setIsPlaying]);

  // ── Share handler ──
  const handleShare = useCallback(() => {
    if (!currentVideo?.id) return;
    const params = new URLSearchParams(isYTSource ? {source:'youtube',title} : {source:'saavn'});
    const url = window.location.origin+'/share/'+encodeURIComponent(currentVideo.id)+'?'+params;
    if (navigator.share) {
      navigator.share({ title: `Listen to ${title} on MeldMusic`, url }).catch(console.error);
    } else {
      navigator.clipboard.writeText(url);
      toast('Link copied to clipboard!');
    }
  }, [currentVideo, title, toast, isYTSource]);

  // ── Guard: nothing to render ──
  if (!currentVideo) return null;

  // ── Shared callback shorthands ──
  const onTogglePlay = () => setIsPlaying(!isPlaying);
  const onToggleFav = () => toggleFavorite(currentVideo);
  const onToggleMute = () => setIsMuted(!isMuted);

  return (
    <>
      <ArtworkAtmosphere image={imageUrl} />
      
      {/* Audio element — only for Saavn songs (keyed by URL so it remounts on song change) */}
      {!isYTSource && audioUrl && (
        <audio
          key={audioUrl+effects}
          crossOrigin={effects?'anonymous':undefined}
          ref={bindAudio}
          data-track={currentVideo.id}
          src={audioUrl}
          onTimeUpdate={() => {
            if (audioRef.current && !isNaN(audioRef.current.duration)) {
              const current = audioRef.current.currentTime;
              const dur = audioRef.current.duration;
              tracker.progress(currentVideo,current);
              blend(audioRef.current,dur-current);
              const pct = current / dur || 0;
              setPlayed(pct);
              if (dur > 0) {
                if (dur - current < 20 || pct > 0.85) {
                  setShouldPrefetch(true);
                } else if (pct < 0.80) {
                  setShouldPrefetch(false);
                }
              }
            }
          }}
          onLoadedMetadata={() => {
            if (!audioRef.current) return;
            audioRef.current.volume = isMuted ? 0 : volume;
            if(resumePoint.current?.id===currentVideo.id) audioRef.current.currentTime=resumePoint.current.time;
            resumePoint.current=null;
            if(handoff.current?.url===audioUrl) audioRef.current.currentTime=handoff.current.time;
            handoff.current=null;
            setDuration(audioRef.current.duration);

          }}
          onSeeking={()=>tracker.seek()}
          onError={()=>{
            if(effects){setBlockedUrl(audioUrl);toast('Playing without EQ: stream does not support it.');return;}
            tracker.finish('error');setIsPlaying(false);toast('Stream unavailable. Try another track.', 'error');}}
          onEnded={handleEnded}
        />
      )}

      {/* Mobile mini player */}
      <MiniPlayer
        title={title}
        artist={artist}
        imageUrl={imageUrl}
        trackId={currentVideo?.id}
        isPlaying={isPlaying}
        played={played}
        isExpanded={!!isExpanded}
        onSeek={seek}
        onNext={handleNext}
        onPrev={playPrevious}
        onTogglePlay={onTogglePlay}
        onExpand={() => setIsExpanded(true)}
      />

      {/* Desktop bottom player bar */}
      <DesktopPlayerBar
        queueCount={playlist.length}
        title={title}
        artist={artist}
        imageUrl={imageUrl}
        trackId={currentVideo?.id}
        isPlaying={isPlaying}
        played={played}
        duration={duration}
        isExpanded={!!isExpanded}
        onTogglePlay={onTogglePlay}
        onExpand={() => setIsExpanded(true)}
        onNext={handleNext}
        onPrev={playPrevious}
        volume={volume}
        isMuted={isMuted}
        onToggleMute={onToggleMute}
        onVolume={value => { setVolume(value); setIsMuted(false); }}
        isFav={isFav}
        onToggleFav={onToggleFav}
        onSeek={seek}
        audioUrl={audioUrl}
        onQueue={()=>setIsExpanded('queue')}
        shuffle={shuffle}
        repeatMode={repeatMode}
        onToggleShuffle={toggleShuffle}
        onCycleRepeat={cycleRepeatMode}
      />

      {/* Full-screen player overlay */}
      <Suspense fallback={null}>
        {isExpanded && <FullScreenPlayer initialQueue={isExpanded==='queue'}
          title={title}
          artist={artist}
          imageUrl={imageUrl}
          currentVideo={currentVideo}
          isPlaying={isPlaying}
          isFav={isFav}
          played={played}
          duration={duration}
          volume={volume}
          isMuted={isMuted}
          shuffle={shuffle}
          repeatMode={repeatMode}
          playlist={playlist}
          currentIndex={currentIndex}
          onTogglePlay={onTogglePlay}
          onToggleFav={onToggleFav}
          onNext={handleNext}
          onPrev={playPrevious}
          onToggleShuffle={toggleShuffle}
          onCycleRepeat={cycleRepeatMode}
          onToggleMute={onToggleMute}
          onCollapse={() => setIsExpanded(false)}
          onShare={handleShare}
          onAddToPlaylist={openAddToPlaylistModal}
          onSetCurrentVideo={setCurrentVideo}
          onRemoveFromQueue={removeFromQueue}
          onClearQueue={clearQueue}
          onReorderQueue={reorderQueue}
          onSeek={seek}
          onVolume={value => { setVolume(value); setIsMuted(false); }}
        />}
      </Suspense>
    </>
  );
};

export default Player;
