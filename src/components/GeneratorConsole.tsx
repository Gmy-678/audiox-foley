import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  UploadCloud, Film, Type, Volume2, Zap, Play, Pause, Clock,
  Music, X, FileWarning, CheckCircle2, GripVertical, Plus, AlertCircle, Info, ChevronDown
} from 'lucide-react';
import './GeneratorConsole.css';
import type { AudioType, GenerationConfig } from '../types';

interface GeneratorConsoleProps {
  onGenerate: (config: GenerationConfig) => void;
  isGenerating: boolean;
}

interface VideoItem {
  id: string;
  file: File;
  previewUrl: string;
  duration: number;
}

const ACCEPTED_FORMATS = ['.mp4', '.mov', '.avi', '.wav', '.webm', '.mkv'];
const RECOMMENDED_DURATION_SEC = 60;
const MAX_VIDEO_COUNT = 5;

const AUDIO_TYPE_OPTIONS: { type: AudioType; label: string; icon: React.ReactNode }[] = [
  { type: 'music', label: 'Music', icon: <Music size={14} /> },
  { type: 'sfx', label: 'Sound Effects', icon: <Zap size={14} /> },
];

interface Preset {
  label: string;
  prompt: string;
}

const PRESETS_MAP: Record<string, Preset[]> = {
  music: [
    {
      label: "Cinematic Orchestral",
      prompt: "Epic cinematic orchestral score with sweeping strings, French horns, and timpani. Slow build from a quiet, mysterious opening to a powerful, emotionally uplifting climax. Grand and majestic atmosphere.",
    },
    {
      label: "Upbeat Electronic",
      prompt: "Upbeat electronic dance music with punchy synth bass, bright arpeggiated leads, and a driving four-on-the-floor kick drum. Energetic, feel-good, summer festival vibe at around 128 BPM.",
    },
    {
      label: "Gentle Piano",
      prompt: "Gentle solo piano melody in a warm, intimate setting. Soft dynamics with subtle reverb, evoking nostalgia and tenderness. Slow tempo, rubato feel, inspired by Nils Frahm or Yiruma.",
    },
    {
      label: "Lo-fi Hip Hop",
      prompt: "Chill lo-fi hip hop beat with dusty vinyl crackle, mellow jazz piano chords, a lazy boom-bap drum pattern, and warm tape-saturated bass. Relaxed, late-night study session mood.",
    },
    {
      label: "Epic Trailer",
      prompt: "Intense hybrid trailer music with massive percussion hits, distorted brass stabs, and rising tension strings. Builds through three distinct acts — tension, escalation, and a thunderous final drop.",
    },
  ],
  sfx: [
    {
      label: "Forest Ambience",
      prompt: "Peaceful forest ambience with layered birdsong, gentle wind rustling through leaves, a distant flowing stream, and occasional soft insect buzzing. Natural, immersive outdoor daytime atmosphere.",
    },
    {
      label: "Rain & Thunder",
      prompt: "Heavy rain falling on rooftops and pavement with rolling distant thunder, occasional close lightning cracks, and water dripping from gutters. Moody, dramatic storm ambience.",
    },
    {
      label: "Urban City",
      prompt: "Busy city street with passing car traffic, distant sirens, pedestrian crosswalk signals, construction noise in the background, and muffled voices of people walking by.",
    },
    {
      label: "Sci-fi Atmosphere",
      prompt: "Futuristic sci-fi spacecraft interior with a low engine hum, electronic console beeps and chirps, hydraulic door hisses, subtle ventilation airflow, and occasional distant metallic clangs.",
    },
    {
      label: "Action Foley",
      prompt: "Dynamic action sequence foley with rapid footsteps on concrete, body impact thuds, glass shattering, dramatic whoosh transitions, and a deep cinematic bass drop impact.",
    },
  ],
};

const GeneratorConsole: React.FC<GeneratorConsoleProps> = ({ onGenerate, isGenerating }) => {
  const [videoItems, setVideoItems] = useState<VideoItem[]>([]);
  const [videoError, setVideoError] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);

  const [selectedType, setSelectedType] = useState<AudioType | null>('music');
  const [prompt, setPrompt] = useState('');
  const [volume, setVolume] = useState(80);
  const [outputDuration, setOutputDuration] = useState(0);
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  const reorderFrom = useRef<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoPlayerRef = useRef<HTMLVideoElement>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3000);
  }, []);

  useEffect(() => {
    const items = videoItems;
    return () => {
      items.forEach(v => URL.revokeObjectURL(v.previewUrl));
      window.clearTimeout(toastTimer.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const validateAndAddFile = useCallback((file: File) => {
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    if (!ACCEPTED_FORMATS.includes(ext)) {
      setVideoError(`Unsupported format "${ext}". Use mp4, mov, avi, wav, webm, or mkv.`);
      return;
    }

    const url = URL.createObjectURL(file);
    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.onloadedmetadata = () => {
      if (probe.duration > RECOMMENDED_DURATION_SEC) {
        showToast(`"${file.name}" is over 1 min — shorter videos work best`);
      }
      setVideoItems(prev => {
        if (prev.length >= MAX_VIDEO_COUNT) {
          URL.revokeObjectURL(url);
          showToast(`Maximum ${MAX_VIDEO_COUNT} videos allowed`);
          return prev;
        }
        return [...prev, {
          id: Math.random().toString(36).substr(2, 9),
          file,
          previewUrl: url,
          duration: Math.round(probe.duration),
        }];
      });
    };
    probe.onerror = () => {
      URL.revokeObjectURL(url);
      setVideoError(`Cannot read "${file.name}". Try another file.`);
    };
    probe.src = url;
  }, [showToast]);

  const handleFileDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
    else if (e.type === 'dragleave') setDragActive(false);
  };

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    setVideoError('');
    Array.from(e.dataTransfer.files).forEach(f => validateAndAddFile(f));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setVideoError('');
    Array.from(e.target.files || []).forEach(f => validateAndAddFile(f));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleRemoveVideo = (index: number) => {
    setVideoItems(prev => {
      URL.revokeObjectURL(prev[index].previewUrl);
      return prev.filter((_, i) => i !== index);
    });
    setIsPlaying(false);
    setPreviewIndex(prev => {
      if (prev === null) return null;
      if (prev === index) return null;
      return prev > index ? prev - 1 : prev;
    });
  };

  const handleClearAll = () => {
    videoItems.forEach(v => URL.revokeObjectURL(v.previewUrl));
    setVideoItems([]);
    setVideoError('');
    setIsPlaying(false);
    setPreviewIndex(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const togglePlayback = () => {
    const vid = videoPlayerRef.current;
    if (!vid) return;
    if (vid.paused) { vid.play(); setIsPlaying(true); }
    else { vid.pause(); setIsPlaying(false); }
  };

  const togglePreview = (index: number) => {
    if (previewIndex === index) {
      setPreviewIndex(null);
      setIsPlaying(false);
    } else {
      setPreviewIndex(index);
      setIsPlaying(false);
    }
  };

  /* ---- Reorder (drag-and-drop) ---- */

  const handleReorderStart = (e: React.DragEvent, index: number) => {
    reorderFrom.current = index;
    e.dataTransfer.effectAllowed = 'move';
    (e.currentTarget as HTMLElement).classList.add('dragging');
  };

  const handleReorderOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverIndex(index);
  };

  const handleReorderDrop = (e: React.DragEvent, toIndex: number) => {
    e.preventDefault();
    const fromIndex = reorderFrom.current;
    if (fromIndex === null || fromIndex === toIndex) {
      reorderFrom.current = null;
      setDragOverIndex(null);
      return;
    }
    setVideoItems(prev => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
    setPreviewIndex(prev => {
      if (prev === null) return null;
      if (prev === fromIndex) return toIndex;
      if (fromIndex < prev && toIndex >= prev) return prev - 1;
      if (fromIndex > prev && toIndex <= prev) return prev + 1;
      return prev;
    });
    reorderFrom.current = null;
    setDragOverIndex(null);
  };

  const handleReorderEnd = (e: React.DragEvent) => {
    (e.currentTarget as HTMLElement).classList.remove('dragging');
    reorderFrom.current = null;
    setDragOverIndex(null);
  };

  /* ---- Derived state ---- */

  const totalDuration = videoItems.reduce((sum, v) => sum + v.duration, 0);
  const canGenerate = videoItems.length > 0 && !isGenerating;

  const handleGenerate = () => {
    if (!canGenerate) return;
    onGenerate({
      audioTypes: selectedType ? [selectedType] : [],
      prompt,
      volume,
      outputDuration: outputDuration || totalDuration,
      videoFiles: videoItems.map(v => v.file),
      videoDuration: totalDuration,
    });
  };

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const single = videoItems.length === 1 ? videoItems[0] : null;

  return (
    <div className="generator-console">
      <div className="gc-inner">
        {/* ─── Section 1: Video Upload ─── */}
        <section className="gc-section">
          <div className="gc-section-header">
            <Film size={18} className="icon-primary" />
            <h3>Upload Video</h3>
            <span className="gc-info-icon" title="Recommended under 1 min">
              <Info size={14} />
            </span>
          </div>

          {/* ── Empty: primary drop zone ── */}
          {videoItems.length === 0 && (
            <div
              className={`drop-zone ${dragActive ? 'drag-active' : ''}`}
              onDragEnter={handleFileDrag}
              onDragLeave={handleFileDrag}
              onDragOver={handleFileDrag}
              onDrop={handleFileDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <UploadCloud size={36} className="icon-secondary" />
              <p className="drop-main">Drop your video here or <strong>browse</strong></p>
              <p className="drop-hint">Supports MP4, MOV, AVI, WAV, WebM — best under 1 min</p>
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED_FORMATS.join(',')}
                onChange={handleFileChange}
                multiple
                hidden
              />
            </div>
          )}

          {/* ── Single video: rich preview ── */}
          {single && (
            <div className="video-preview-container">
              <div className="video-player-wrap">
                <video
                  ref={videoPlayerRef}
                  src={single.previewUrl}
                  className="video-player"
                  onEnded={() => setIsPlaying(false)}
                  onPause={() => setIsPlaying(false)}
                  onPlay={() => setIsPlaying(true)}
                />
                <button className="video-play-overlay" onClick={togglePlayback}>
                  {isPlaying
                    ? <Pause size={28} fill="white" color="white" />
                    : <Play size={28} fill="white" color="white" />
                  }
                </button>
                <span className="video-duration-badge">{formatDuration(single.duration)}</span>
              </div>

              <div className="video-info-bar">
                <div className="video-info-left">
                  <CheckCircle2 size={16} className="icon-success" />
                  <div className="video-info-text">
                    <span className="file-name">{single.file.name}</span>
                    <span className="file-detail">
                      {formatDuration(single.duration)} &middot; {(single.file.size / 1024 / 1024).toFixed(1)} MB
                    </span>
                  </div>
                </div>
                <button className="btn-text" onClick={() => handleRemoveVideo(0)}>
                  <X size={14} /> Remove
                </button>
              </div>

              {videoItems.length < MAX_VIDEO_COUNT && (
                <button
                  className="add-more-link"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Plus size={12} />
                  <span>Add more videos</span>
                </button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED_FORMATS.join(',')}
                onChange={handleFileChange}
                multiple
                hidden
              />
            </div>
          )}

          {/* ── Multiple videos: compact sortable list ── */}
          {videoItems.length > 1 && (
            <div className="video-list-container">
              {/* Inline preview player */}
              {previewIndex !== null && videoItems[previewIndex] && (
                <div className="video-list-preview">
                  <div className="video-player-wrap video-player-wrap--compact">
                    <video
                      ref={videoPlayerRef}
                      key={videoItems[previewIndex].id}
                      src={videoItems[previewIndex].previewUrl}
                      className="video-player"
                      onEnded={() => setIsPlaying(false)}
                      onPause={() => setIsPlaying(false)}
                      onPlay={() => setIsPlaying(true)}
                    />
                    <button className="video-play-overlay" onClick={togglePlayback}>
                      {isPlaying
                        ? <Pause size={24} fill="white" color="white" />
                        : <Play size={24} fill="white" color="white" />
                      }
                    </button>
                    <span className="video-duration-badge">
                      {formatDuration(videoItems[previewIndex].duration)}
                    </span>
                    <button
                      className="video-preview-close"
                      onClick={() => { setPreviewIndex(null); setIsPlaying(false); }}
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
              )}

              <div className="video-list">
                {videoItems.map((item, index) => (
                  <div
                    key={item.id}
                    className={`video-list-item${dragOverIndex === index ? ' drag-over' : ''}${previewIndex === index ? ' active' : ''}`}
                    draggable
                    onDragStart={e => handleReorderStart(e, index)}
                    onDragOver={e => handleReorderOver(e, index)}
                    onDrop={e => handleReorderDrop(e, index)}
                    onDragEnd={handleReorderEnd}
                    onDragLeave={() => setDragOverIndex(null)}
                  >
                    <div className="video-item-grip" title="Drag to reorder">
                      <GripVertical size={14} />
                    </div>
                    <span className="video-item-order">{index + 1}</span>
                    <div
                      className="video-item-thumb"
                      onClick={() => togglePreview(index)}
                      title="Click to preview"
                    >
                      <video src={item.previewUrl} preload="metadata" muted />
                      <div className="thumb-play-icon">
                        <Play size={12} fill="white" color="white" />
                      </div>
                    </div>
                    <div className="video-item-info">
                      <span className="video-item-name">{item.file.name}</span>
                      <span className="video-item-detail">
                        {formatDuration(item.duration)} &middot; {(item.file.size / 1024 / 1024).toFixed(1)} MB
                      </span>
                    </div>
                    <button
                      className="video-item-remove"
                      onClick={() => handleRemoveVideo(index)}
                      title="Remove"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>

              <div className="video-list-footer">
                <span className="video-list-summary">
                  {videoItems.length} videos &middot; {formatDuration(totalDuration)}
                </span>
                <div className="video-list-actions">
                  {videoItems.length < MAX_VIDEO_COUNT && (
                    <button
                      className="btn-text btn-add"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Plus size={12} /> Add
                    </button>
                  )}
                  <button className="btn-text" onClick={handleClearAll}>
                    <X size={14} /> Clear all
                  </button>
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED_FORMATS.join(',')}
                onChange={handleFileChange}
                multiple
                hidden
              />
            </div>
          )}

          {videoError && (
            <div className="file-error">
              <FileWarning size={14} />
              <span>{videoError}</span>
            </div>
          )}
        </section>

        {/* ─── Section 2: Prompt ─── */}
        <section className="gc-section">
          <div className="gc-section-header">
            <Type size={18} className="icon-primary" />
            <h3>Prompt</h3>
            <span className="gc-hint">Optional</span>
          </div>

          <div className="gc-textarea-wrap">
            <textarea
              className="gc-textarea"
              placeholder={
                selectedType === 'music'
                  ? 'Describe the mood, genre, instruments, and tempo you want — e.g. "Warm acoustic guitar fingerpicking with soft strings, gentle and nostalgic, slow tempo"'
                  : selectedType === 'sfx'
                    ? 'Describe the sounds, environment, and atmosphere — e.g. "Quiet library with clock ticking, pages turning, and distant muffled footsteps"'
                    : 'Describe the audio you want — mood, style, specific sounds…'
              }
              value={prompt}
              onChange={e => {
                if (e.target.value.length <= 1000) setPrompt(e.target.value);
              }}
              maxLength={1000}
              rows={3}
            />
            <div className="gc-textarea-bar">
              <div className="gc-type-chips">
                {AUDIO_TYPE_OPTIONS.map(opt => (
                  <button
                    key={opt.type}
                    className={`gc-type-chip ${selectedType === opt.type ? 'active' : ''}`}
                    onClick={() => setSelectedType(prev => prev === opt.type ? null : opt.type)}
                  >
                    {opt.icon}
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
              <span className="gc-char-count">{prompt.length}/1000</span>
            </div>
          </div>

          {selectedType && PRESETS_MAP[selectedType] && (
            <div className="preset-chips">
              {PRESETS_MAP[selectedType].map(p => (
                <button key={p.label} className="chip" onClick={() => setPrompt(p.prompt)}>
                  {p.label}
                </button>
              ))}
            </div>
          )}
        </section>

        {/* ─── Section 3: Advanced (collapsed by default) ─── */}
        <button className="gc-advanced-toggle" onClick={() => setAdvancedOpen(prev => !prev)}>
          <span>Advanced</span>
          <ChevronDown size={14} className={`gc-chevron ${advancedOpen ? 'open' : ''}`} />
        </button>

        {advancedOpen && (
          <section className="gc-section gc-section-compact">
            <div className="gc-advanced-row">
              <div className="gc-advanced-label">
                <Clock size={14} />
                <span>Duration</span>
                <span className="gc-label-value">
                  {outputDuration === 0 ? 'Match video' : formatDuration(outputDuration)}
                </span>
              </div>
              <div className="gc-duration-mode">
                <button
                  className={`gc-dur-option ${outputDuration === 0 ? 'active' : ''}`}
                  onClick={() => setOutputDuration(0)}
                >
                  Match video
                </button>
                <button
                  className={`gc-dur-option ${outputDuration > 0 ? 'active' : ''}`}
                  onClick={() => { if (outputDuration === 0) setOutputDuration(30); }}
                >
                  Custom
                </button>
              </div>
              {outputDuration > 0 && (
                <input
                  type="range"
                  min={5}
                  max={600}
                  step={5}
                  value={outputDuration}
                  onChange={e => setOutputDuration(Number(e.target.value))}
                  className="styled-slider"
                />
              )}
            </div>

            <div className="gc-advanced-row">
              <div className="gc-advanced-label">
                <Volume2 size={14} />
                <span>Volume</span>
                <span className="gc-label-value">{volume}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={volume}
                onChange={e => setVolume(Number(e.target.value))}
                className="styled-slider"
              />
            </div>
          </section>
        )}
      </div>

      {/* ─── Generate Action ─── */}
      <div className="gc-action">
        <button
          className={`generate-btn ${isGenerating ? 'generating' : ''}`}
          disabled={!canGenerate}
          onClick={handleGenerate}
        >
          {isGenerating ? (
            <>
              <span className="spinner" />
              Analyzing Video & Generating Audio…
            </>
          ) : (
            <>
              <Zap size={18} fill="currentColor" />
              Generate
            </>
          )}
        </button>
        {canGenerate && !isGenerating && (
          <div className="gc-action-hint">Will generate 2 versions for you to choose from</div>
        )}
      </div>

      {/* ─── Toast ─── */}
      {toast && (
        <div className="gc-toast">
          <AlertCircle size={14} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
};

export default GeneratorConsole;
