import { createContext, useContext, useState, useRef, useEffect, ReactNode } from 'react';

export interface AudioTrack {
  id: number;
  title: string;
  author?: string;
  audioUrl: string;
  thumbnailUrl?: string;
  contentId?: number;
  episodeId?: number;
}

interface AudioPlayerContextType {
  currentTrack: AudioTrack | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  playTrack: (track: AudioTrack) => void;
  pause: () => void;
  resume: () => void;
  togglePlayPause: () => void;
  seek: (time: number) => void;
  setVolume: (volume: number) => void;
  playNext: () => void;
  playPrevious: () => void;
  playlist: AudioTrack[];
  setPlaylist: (tracks: AudioTrack[]) => void;
}

const AudioPlayerContext = createContext<AudioPlayerContextType | undefined>(undefined);

export const useAudioPlayer = () => {
  const context = useContext(AudioPlayerContext);
  if (!context) {
    throw new Error('useAudioPlayer must be used within AudioPlayerProvider');
  }
  return context;
};

interface AudioPlayerProviderProps {
  children: ReactNode;
}

export const AudioPlayerProvider = ({ children }: AudioPlayerProviderProps) => {
  const [currentTrack, setCurrentTrack] = useState<AudioTrack | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(1); // 0 ~ 1
  const [playlist, setPlaylist] = useState<AudioTrack[]>([]);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(-1);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  // 오디오 엘리먼트 초기화
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const audio = new Audio();
      audioRef.current = audio;

      const handleLoadedMetadata = () => {
        setDuration(audio.duration);
      };

      const handleTimeUpdate = () => {
        setCurrentTime(audio.currentTime);
      };

      const handlePlay = () => {
        setIsPlaying(true);
      };

      const handlePause = () => {
        setIsPlaying(false);
      };

      // 이벤트 리스너
      audio.addEventListener('loadedmetadata', handleLoadedMetadata);
      audio.addEventListener('timeupdate', handleTimeUpdate);
      audio.addEventListener('play', handlePlay);
      audio.addEventListener('pause', handlePause);

      return () => {
        audio.pause();
        audio.src = '';
        audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
        audio.removeEventListener('timeupdate', handleTimeUpdate);
        audio.removeEventListener('play', handlePlay);
        audio.removeEventListener('pause', handlePause);
      };
    }
  }, []);

  // 오디오 종료 시 다음 트랙 재생
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
      // 다음 트랙 자동 재생
      if (currentTrackIndex >= 0 && currentTrackIndex < playlist.length - 1) {
        const nextTrack = playlist[currentTrackIndex + 1];
        setCurrentTrackIndex(currentTrackIndex + 1);
        setCurrentTrack(nextTrack);
        // playTrack이 호출되면 자동으로 재생됨
      }
    };

    audio.addEventListener('ended', handleEnded);
    return () => {
      audio.removeEventListener('ended', handleEnded);
    };
  }, [currentTrackIndex, playlist]);

  // 볼륨 조절
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  // 트랙 변경 시 오디오 소스 업데이트 및 자동 재생
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;

    audio.src = currentTrack.audioUrl;
    audio.load();
    
    // playTrack으로 호출된 경우에만 자동 재생
    // (ended 이벤트로 인한 트랙 변경은 자동 재생하지 않음)
    const shouldAutoPlay = audio.dataset.autoPlay === 'true';
    if (shouldAutoPlay) {
      audio.play().catch((error) => {
        console.error('Error auto-playing track:', error);
      });
      delete audio.dataset.autoPlay;
    }
  }, [currentTrack]);

  // 오디오 종료 시 다음 트랙 재생
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
      // 다음 트랙 자동 재생
      if (currentTrackIndex >= 0 && currentTrackIndex < playlist.length - 1) {
        const nextTrack = playlist[currentTrackIndex + 1];
        const nextIndex = currentTrackIndex + 1;
        setCurrentTrackIndex(nextIndex);
        // 자동 재생을 위해 플래그 설정
        if (audio) {
          audio.dataset.autoPlay = 'true';
        }
        setCurrentTrack(nextTrack);
      }
    };

    audio.addEventListener('ended', handleEnded);
    return () => {
      audio.removeEventListener('ended', handleEnded);
    };
  }, [currentTrackIndex, playlist]);

  const playTrack = (track: AudioTrack) => {
    setCurrentTrack(track);
    const index = playlist.findIndex(t => t.id === track.id);
    if (index >= 0) {
      setCurrentTrackIndex(index);
    }
    if (audioRef.current) {
      audioRef.current.dataset.autoPlay = 'true';
      audioRef.current.src = track.audioUrl;
      audioRef.current.load();
      audioRef.current.play().catch((error) => {
        console.error('Error playing audio:', error);
      });
    }
  };

  const pause = () => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
  };

  const resume = () => {
    if (audioRef.current) {
      audioRef.current.play().catch((error) => {
        console.error('Error playing audio:', error);
      });
    }
  };

  const togglePlayPause = () => {
    if (audioRef.current) {
      if (isPlaying) {
        pause();
      } else {
        resume();
      }
    }
  };

  const seek = (time: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const setVolume = (newVolume: number) => {
    const clampedVolume = Math.max(0, Math.min(1, newVolume));
    setVolumeState(clampedVolume);
  };

  const playNext = () => {
    if (currentTrackIndex >= 0 && currentTrackIndex < playlist.length - 1) {
      const nextTrack = playlist[currentTrackIndex + 1];
      setCurrentTrackIndex(currentTrackIndex + 1);
      playTrack(nextTrack);
    }
  };

  const playPrevious = () => {
    if (currentTrackIndex > 0) {
      const prevTrack = playlist[currentTrackIndex - 1];
      setCurrentTrackIndex(currentTrackIndex - 1);
      playTrack(prevTrack);
    } else if (audioRef.current) {
      // 첫 번째 트랙이면 처음부터 재생
      audioRef.current.currentTime = 0;
    }
  };

  const handleSetPlaylist = (tracks: AudioTrack[]) => {
    setPlaylist(tracks);
    if (tracks.length > 0 && !currentTrack) {
      setCurrentTrackIndex(0);
    }
  };

  return (
    <AudioPlayerContext.Provider
      value={{
        currentTrack,
        isPlaying,
        currentTime,
        duration,
        volume,
        playTrack,
        pause,
        resume,
        togglePlayPause,
        seek,
        setVolume,
        playNext,
        playPrevious,
        playlist,
        setPlaylist: handleSetPlaylist,
      }}
    >
      {children}
    </AudioPlayerContext.Provider>
  );
};
