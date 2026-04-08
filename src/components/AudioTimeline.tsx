import React, { useState } from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2 } from 'lucide-react';
import './AudioTimeline.css';
import type { GeneratedVersion } from '../App';

interface AudioTimelineProps {
  version: GeneratedVersion;
  activeTrackId: string | null;
  onSelectTrack: (id: string | null) => void;
}

const AudioTimeline: React.FC<AudioTimelineProps> = ({ version, activeTrackId, onSelectTrack }) => {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  const activeTrack = activeTrackId
    ? version.tracks.find((t) => t.id === activeTrackId)
    : null;

  const displayColor = activeTrack?.color ?? 'var(--primary)';
  const displayLabel = activeTrack?.label ?? 'Full Mix';

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const currentTime = Math.round((progress / 100) * version.duration);

  return (
    <div className="at-container">
      {/* Transport Controls */}
      <div className="at-transport">
        <button className="at-ctrl" onClick={() => setProgress(0)}>
          <SkipBack size={16} />
        </button>
        <button className="at-play" onClick={() => setPlaying(!playing)} style={{ background: displayColor }}>
          {playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
        </button>
        <button className="at-ctrl">
          <SkipForward size={16} />
        </button>
      </div>

      {/* Track Info + Waveform */}
      <div className="at-core">
        <div className="at-meta">
          <div className="at-track-dot" style={{ background: displayColor }} />
          <span className="at-track-label">{displayLabel}</span>
          <span className="at-time">{formatTime(currentTime)} / {formatTime(version.duration)}</span>
        </div>

        <div className="at-waveform-wrap">
          {/* Multi-layer stacked mini waveforms */}
          <div className="at-wave-stack">
            {version.tracks.map((t) => {
              const isActive = !activeTrackId || activeTrackId === t.id;
              return (
                <div
                  key={t.id}
                  className={`at-wave-layer ${isActive ? 'active' : 'dimmed'}`}
                  onClick={() => onSelectTrack(activeTrackId === t.id ? null : t.id)}
                >
                  {Array.from({ length: 80 }).map((_, i) => (
                    <div
                      key={i}
                      className="at-bar"
                      style={{
                        height: `${Math.max(15, Math.random() * 100)}%`,
                        background: t.color,
                      }}
                    />
                  ))}
                </div>
              );
            })}
          </div>

          {/* Progress overlay */}
          <div className="at-progress" style={{ width: `${progress}%` }}>
            <div className="at-playhead" style={{ borderColor: displayColor }} />
          </div>

          {/* Scrub */}
          <input
            type="range"
            className="at-scrubber"
            min={0}
            max={100}
            value={progress}
            onChange={(e) => setProgress(Number(e.target.value))}
          />
        </div>
      </div>

      {/* Volume */}
      <div className="at-volume">
        <Volume2 size={16} className="at-vol-icon" />
        <div className="at-vol-bar">
          <div className="at-vol-fill" style={{ width: '75%', background: displayColor }} />
        </div>
      </div>
    </div>
  );
};

export default AudioTimeline;
