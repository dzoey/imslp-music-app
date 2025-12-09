import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipBack, SkipForward, Shuffle, List, Volume2, VolumeX, Radio } from 'lucide-react';
import { getProxyUrl } from '../services/api';

function RadioPlayer({ tracks, onLoadTracks, loading, filtersChanged }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [shuffleMode, setShuffleMode] = useState(false);
  const [shuffledIndices, setShuffledIndices] = useState([]);
  const [volume, setVolume] = useState(0.7);
  const [muted, setMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [loaded, setLoaded] = useState(false);
  
  const audioRef = useRef(null);

  const currentTrack = tracks.length > 0 
    ? tracks[shuffleMode ? shuffledIndices[currentIndex] : currentIndex] 
    : null;

  // Shuffle indices when shuffle mode changes or tracks change
  useEffect(() => {
    if (tracks.length > 0) {
      const indices = [...Array(tracks.length).keys()];
      if (shuffleMode) {
        for (let i = indices.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [indices[i], indices[j]] = [indices[j], indices[i]];
        }
      }
      setShuffledIndices(indices);
    }
  }, [tracks, shuffleMode]);

  // Handle audio events
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
    const handleDurationChange = () => setDuration(audio.duration);
    const handleEnded = () => playNext();
    const handleCanPlay = () => setLoaded(true);

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('durationchange', handleDurationChange);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('canplay', handleCanPlay);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('durationchange', handleDurationChange);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('canplay', handleCanPlay);
    };
  }, [currentIndex, tracks.length]);

  // Update volume
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = muted ? 0 : volume;
    }
  }, [volume, muted]);

  // Play current track when it changes
  useEffect(() => {
    if (currentTrack && audioRef.current && isPlaying) {
      audioRef.current.play().catch(console.error);
    }
  }, [currentTrack]);

  const handleLoadTracks = async () => {
    const newTracks = await onLoadTracks();
    if (newTracks && newTracks.length > 0) {
      setCurrentIndex(0);
      setLoaded(false);
    }
  };

  const togglePlay = useCallback(() => {
    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(console.error);
    }
    setIsPlaying(!isPlaying);
  }, [isPlaying]);

  const playNext = useCallback(() => {
    if (tracks.length === 0) return;
    setCurrentIndex(prev => (prev + 1) % tracks.length);
    setLoaded(false);
    setIsPlaying(true);
  }, [tracks.length]);

  const playPrevious = useCallback(() => {
    if (tracks.length === 0) return;
    setCurrentIndex(prev => (prev - 1 + tracks.length) % tracks.length);
    setLoaded(false);
    setIsPlaying(true);
  }, [tracks.length]);

  const handleSeek = (e) => {
    const value = parseFloat(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = value;
      setCurrentTime(value);
    }
  };

  const formatTime = (seconds) => {
    if (!seconds || isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (tracks.length === 0 && !loading) {
    return (
      <div className="bg-white rounded-xl shadow-md p-12">
        <div className="text-center">
          <Radio className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-600">IMSLP Radio</h3>
          <p className="text-gray-400 mt-2 mb-6">
            Select filters and click "Load Radio" to start streaming classical music
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-md overflow-hidden">
      {/* Now Playing Header */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-700 text-white p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <Radio className="w-5 h-5" />
            <span className="font-medium">IMSLP Radio</span>
          </div>
          {filtersChanged && tracks.length > 0 && (
            <button
              onClick={handleLoadTracks}
              className="text-sm bg-white/20 hover:bg-white/30 px-3 py-1 rounded-full transition"
            >
              Refresh Tracks
            </button>
          )}
        </div>

        {currentTrack ? (
          <div>
            <h2 className="text-2xl font-bold mb-1">{currentTrack.workTitle}</h2>
            <p className="text-indigo-200">
              {currentTrack.composer}
              {currentTrack.compositionDate && ` • ${currentTrack.compositionDate}`}
            </p>
          </div>
        ) : (
          <div className="text-indigo-200">
            {loading ? 'Loading tracks...' : 'No track selected'}
          </div>
        )}
      </div>

      {/* Audio Element */}
      {currentTrack && (
        <audio
          ref={audioRef}
          src={getProxyUrl(currentTrack.url)}
          preload="metadata"
        />
      )}

      {/* Progress Bar */}
      <div className="px-6 pt-4">
        <input
          type="range"
          min="0"
          max={duration || 100}
          value={currentTime}
          onChange={handleSeek}
          className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
        />
        <div className="flex justify-between text-sm text-gray-500 mt-1">
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(duration)}</span>
        </div>
      </div>

      {/* Controls */}
      <div className="px-6 py-4">
        <div className="flex items-center justify-center space-x-6">
          {/* Shuffle */}
          <button
            onClick={() => setShuffleMode(!shuffleMode)}
            className={`p-2 rounded-full transition ${
              shuffleMode 
                ? 'text-indigo-600 bg-indigo-100' 
                : 'text-gray-500 hover:bg-gray-100'
            }`}
            title={shuffleMode ? 'Shuffle On' : 'Shuffle Off'}
          >
            <Shuffle className="w-5 h-5" />
          </button>

          {/* Previous */}
          <button
            onClick={playPrevious}
            disabled={tracks.length === 0}
            className="p-3 text-gray-700 hover:bg-gray-100 rounded-full transition disabled:opacity-50"
          >
            <SkipBack className="w-6 h-6" />
          </button>

          {/* Play/Pause */}
          <button
            onClick={togglePlay}
            disabled={!currentTrack || !loaded}
            className="p-4 bg-indigo-600 text-white rounded-full hover:bg-indigo-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isPlaying ? (
              <Pause className="w-8 h-8" />
            ) : (
              <Play className="w-8 h-8 ml-1" />
            )}
          </button>

          {/* Next */}
          <button
            onClick={playNext}
            disabled={tracks.length === 0}
            className="p-3 text-gray-700 hover:bg-gray-100 rounded-full transition disabled:opacity-50"
          >
            <SkipForward className="w-6 h-6" />
          </button>

          {/* Playlist mode indicator */}
          <button
            className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition"
            title="Sequential playback"
          >
            <List className="w-5 h-5" />
          </button>
        </div>

        {/* Volume */}
        <div className="flex items-center justify-center space-x-3 mt-4">
          <button
            onClick={() => setMuted(!muted)}
            className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition"
          >
            {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={volume}
            onChange={(e) => setVolume(parseFloat(e.target.value))}
            className="w-32 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
          />
        </div>
      </div>

      {/* Track List */}
      {tracks.length > 0 && (
        <div className="border-t">
          <div className="px-6 py-3 bg-gray-50 border-b">
            <h3 className="font-medium text-gray-700">
              Playlist ({tracks.length} tracks)
            </h3>
          </div>
          <div className="max-h-64 overflow-y-auto scrollbar-thin">
            {tracks.map((track, index) => (
              <button
                key={track.id || index}
                onClick={() => {
                  setCurrentIndex(shuffleMode ? shuffledIndices.indexOf(index) : index);
                  setLoaded(false);
                  setIsPlaying(true);
                }}
                className={`w-full px-6 py-3 text-left hover:bg-gray-50 transition ${
                  (shuffleMode ? shuffledIndices[currentIndex] : currentIndex) === index
                    ? 'bg-indigo-50 border-l-4 border-indigo-600'
                    : ''
                }`}
              >
                <p className="font-medium text-gray-800 truncate">{track.workTitle}</p>
                <p className="text-sm text-gray-500 truncate">{track.composer}</p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default RadioPlayer;