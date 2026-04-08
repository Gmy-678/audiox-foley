import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Download, ExternalLink, Play, Pause, RefreshCw,
  ChevronDown, Clock, Layers, Maximize2, X,
  Film, Music2, Gift, Pencil
} from 'lucide-react';
import './OutputPanel.css';
import type { GeneratedVersion, GenerationGroup } from '../types';

interface OutputPanelProps {
  history: GenerationGroup[];
  onRegenerateVersion: (groupId: string, versionIndex: number) => void;
  onSwapVersions: (groupId: string) => void;
  onReorderGroups: (fromIndex: number, toIndex: number) => void;
  onRenameGroup: (groupId: string, newName: string) => void;
}

const STUDIO_URL = 'https://studio.audiox.com';

const OutputPanel: React.FC<OutputPanelProps> = ({
  history,
  onRegenerateVersion,
  onSwapVersions,
  onRenameGroup,
}) => {
  const [downloadMenuId, setDownloadMenuId] = useState<string | null>(null);
  const [fullscreenVersion, setFullscreenVersion] = useState<GeneratedVersion | null>(null);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const renameInputRef = useRef<HTMLInputElement>(null);
  const downloadMenuRef = useRef<HTMLDivElement>(null);

  const startRename = useCallback((e: React.MouseEvent, groupId: string, currentName: string) => {
    e.stopPropagation();
    setEditingGroupId(groupId);
    setEditValue(currentName);
  }, []);

  const commitRename = useCallback(() => {
    if (editingGroupId && editValue.trim()) {
      onRenameGroup(editingGroupId, editValue);
    }
    setEditingGroupId(null);
  }, [editingGroupId, editValue, onRenameGroup]);

  const cancelRename = useCallback(() => {
    setEditingGroupId(null);
  }, []);

  useEffect(() => {
    if (editingGroupId && renameInputRef.current) {
      renameInputRef.current.focus();
      renameInputRef.current.select();
    }
  }, [editingGroupId]);

  useEffect(() => {
    if (!downloadMenuId) return;
    const close = (e: MouseEvent) => {
      if (downloadMenuRef.current && !downloadMenuRef.current.contains(e.target as Node)) {
        setDownloadMenuId(null);
      }
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [downloadMenuId]);

  const toggleGroupCollapse = useCallback((groupId: string) => {
    setExpandedGroups(prev => {
      const next = new Set(prev);
      if (next.has(groupId)) next.delete(groupId);
      else next.add(groupId);
      return next;
    });
  }, []);
  // ── Version-level drag state (within a group) ──
  const [dragVersionKey, setDragVersionKey] = useState<string | null>(null);
  const [dropVersionKey, setDropVersionKey] = useState<string | null>(null);

  const handleDownloadVideo = (e: React.MouseEvent, version: GeneratedVersion) => {
    e.stopPropagation();
    console.log(`[Download Video] ${version.id}: "${version.name}"`);
    setDownloadMenuId(null);
  };

  const handleDownloadStems = (e: React.MouseEvent, version: GeneratedVersion) => {
    e.stopPropagation();
    console.log(`[Download Stems] ${version.id}: "${version.name}"`);
    setDownloadMenuId(null);
  };

  // ── Version DnD handlers (swap within group) ──
  const versionKey = (groupId: string, vi: number) => `${groupId}:${vi}`;

  const onVersionDragStart = (e: React.DragEvent, groupId: string, vi: number) => {
    e.stopPropagation();
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', `version:${groupId}:${vi}`);
    setDragVersionKey(versionKey(groupId, vi));
  };

  const onVersionDragOver = (e: React.DragEvent, groupId: string, vi: number) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';
    const key = versionKey(groupId, vi);
    if (dragVersionKey && dragVersionKey !== key) {
      const [, dragGid] = dragVersionKey.split(':');
      if (dragGid === groupId) {
        setDropVersionKey(key);
      }
    }
  };

  const onVersionDragLeave = (e: React.DragEvent) => {
    e.stopPropagation();
    setDropVersionKey(null);
  };

  const onVersionDrop = (e: React.DragEvent, groupId: string, vi: number) => {
    e.preventDefault();
    e.stopPropagation();
    if (dragVersionKey) {
      const [, dragGid, dragVi] = dragVersionKey.split(':');
      if (dragGid === groupId && Number(dragVi) !== vi) {
        onSwapVersions(groupId);
      }
    }
    setDragVersionKey(null);
    setDropVersionKey(null);
  };

  const onVersionDragEnd = () => {
    setDragVersionKey(null);
    setDropVersionKey(null);
  };

  const currentGroup = history[0];
  const olderHistory = history.slice(1);

  return (
    <div className="op-root">
      <div className="op-title-bar">
        <Layers size={18} className="icon-primary" />
        <h2>Generation Results</h2>
      </div>

      {/* Main View: Only Current Group */}
      {currentGroup && (
        <div className="op-active-group">
          <div className="gen-group active-group-card">
            <div className="gen-group-header">
              {editingGroupId === currentGroup.id ? (
                <input
                  ref={renameInputRef}
                  className="gen-group-rename-input"
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  onBlur={commitRename}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitRename();
                    else if (e.key === 'Escape') cancelRename();
                  }}
                  onClick={(e) => e.stopPropagation()}
                />
              ) : (
                <span className="gen-group-prompt" onDoubleClick={(e) => startRename(e, currentGroup.id, currentGroup.prompt)}>
                  {currentGroup.prompt}
                </span>
              )}

              <button
                className="gen-group-rename-btn"
                onClick={(e) => startRename(e, currentGroup.id, currentGroup.prompt)}
                title="Rename"
              >
                <Pencil size={12} />
              </button>
              <span className="gen-group-time"><Clock size={12} /> {currentGroup.createdAt}</span>
            </div>

            <div className="gen-group-versions">
              {currentGroup.versions.map((v, i) => {
                const vk = versionKey(currentGroup.id, i);
                const isRegen = !!v.isRegenerating;
                const isDraggedVersion = dragVersionKey === vk;
                const isVersionDropTarget = dropVersionKey === vk;
                const showDownloadMenu = downloadMenuId === v.id;

                return (
                  <div
                    key={v.id}
                    className={`version-slot ${isDraggedVersion ? 'dragging' : ''} ${isVersionDropTarget ? 'drop-target' : ''}`}
                    draggable
                    onDragStart={(e) => onVersionDragStart(e, currentGroup.id, i)}
                    onDragOver={(e) => onVersionDragOver(e, currentGroup.id, i)}
                    onDragLeave={onVersionDragLeave}
                    onDrop={(e) => onVersionDrop(e, currentGroup.id, i)}
                    onDragEnd={onVersionDragEnd}
                  >
                    <div className={`version-card ${isRegen ? 'regenerating' : ''}`}>
                      <VersionVideoPlayer
                        version={v}
                        versionIndex={i}
                        onExpand={() => setFullscreenVersion(v)}
                      />

                      <div className="vc-body">
                        <div className="vc-head">
                          <span className="vc-label">Version {i + 1}</span>
                          <span className="vc-time">{v.createdAt}</span>
                        </div>

                        <div className="vc-badges">
                          {v.tracks.map((t) => (
                            <span key={t.id} className="vc-badge" style={{ color: t.color, borderColor: t.color }}>
                              {t.label}
                            </span>
                          ))}
                        </div>

                        <div className="vc-actions">
                          <div className="vc-download-wrap" ref={showDownloadMenu ? downloadMenuRef : undefined}>
                            <button
                              className={`vc-btn vc-btn-download ${showDownloadMenu ? 'active' : ''}`}
                              onClick={(e) => { e.stopPropagation(); setDownloadMenuId(showDownloadMenu ? null : v.id); }}
                            >
                              <Download size={13} />
                              Download
                              <ChevronDown size={11} className={`dl-chevron ${showDownloadMenu ? 'open' : ''}`} />
                            </button>

                            {showDownloadMenu && (
                              <div className="dl-dropdown">
                                <button className="dl-option" onClick={(e) => handleDownloadVideo(e, v)}>
                                  <Film size={14} />
                                  <div className="dl-option-text">
                                    <span className="dl-option-label">Video</span>
                                    <span className="dl-option-desc">Video with generated audio</span>
                                  </div>
                                </button>
                                <button className="dl-option dl-option-stems" onClick={(e) => handleDownloadStems(e, v)}>
                                  <Music2 size={14} />
                                  <div className="dl-option-text">
                                    <span className="dl-option-label">
                                      Stems
                                      <span className="dl-free-badge"><Gift size={10} /> Free</span>
                                    </span>
                                    <span className="dl-option-desc">Individual audio tracks</span>
                                  </div>
                                </button>
                              </div>
                            )}
                          </div>

                          <button
                            className={`vc-btn vc-btn-regen ${isRegen ? 'spinning' : ''}`}
                            onClick={(e) => { e.stopPropagation(); onRegenerateVersion(currentGroup.id, i); }}
                            disabled={isRegen}
                          >
                            <RefreshCw size={13} /> {isRegen ? 'Regen…' : 'Regen'}
                          </button>
                          <button
                            className="vc-btn vc-btn-studio"
                            onClick={(e) => { e.stopPropagation(); window.open(STUDIO_URL, '_blank'); }}
                          >
                            <ExternalLink size={13} /> Studio
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* History List (Collapsible items) */}
      {olderHistory.length > 0 && (
        <div className="history-carousel-wrapper">
          <div className="history-carousel-header">
            <h3>History</h3>
            <span className="op-count">{history.length} generation{history.length !== 1 ? 's' : ''}</span>
          </div>
          <div className="history-carousel">
            {olderHistory.map((group, gi) => {
              const isExpanded = expandedGroups.has(group.id);
              const displayIndex = olderHistory.length - gi;
              const shortName = group.prompt.length > 25 ? group.prompt.slice(0, 25) + '...' : group.prompt;

              return (
                <div key={group.id} className="hc-item-wrapper">
                  <div
                    className={`hc-item ${isExpanded ? 'active' : ''}`}
                    onClick={() => toggleGroupCollapse(group.id)}
                  >
                    <div className="hc-left">
                      <span className="hc-hash">#</span>
                      <span className="hc-num">{displayIndex}</span>
                    </div>
                    <div className="hc-content">
                      <span className="hc-title" title={group.prompt}>{shortName}</span>
                      <span className="hc-time"><Clock size={10} /> {group.createdAt}</span>
                    </div>
                    <ChevronDown size={14} className={`hc-chevron ${isExpanded ? 'open' : ''}`} />
                  </div>

                  {/* Expanded versions for this history item */}
                  <div className={`hc-collapsible ${!isExpanded ? 'collapsed' : ''}`}>
                    <div className="hc-collapsible-inner">
                      <div className="gen-group-versions">
                        {group.versions.map((v, i) => {
                        const showDownloadMenu = downloadMenuId === v.id;
                        const isRegen = !!v.isRegenerating;

                        return (
                          <div key={v.id} className="version-slot">
                            <div className={`version-card ${isRegen ? 'regenerating' : ''}`}>
                              <VersionVideoPlayer
                                version={v}
                                versionIndex={i}
                                onExpand={() => setFullscreenVersion(v)}
                              />

                              <div className="vc-body">
                                <div className="vc-head">
                                  <span className="vc-label">Version {i + 1}</span>
                                  <span className="vc-time">{v.createdAt}</span>
                                </div>

                                <div className="vc-badges">
                                  {v.tracks.map((t) => (
                                    <span key={t.id} className="vc-badge" style={{ color: t.color, borderColor: t.color }}>
                                      {t.label}
                                    </span>
                                  ))}
                                </div>

                                <div className="vc-actions">
                                  <div className="vc-download-wrap" ref={showDownloadMenu ? downloadMenuRef : undefined}>
                                    <button
                                      className={`vc-btn vc-btn-download ${showDownloadMenu ? 'active' : ''}`}
                                      onClick={(e) => { e.stopPropagation(); setDownloadMenuId(showDownloadMenu ? null : v.id); }}
                                    >
                                      <Download size={13} /> Download
                                      <ChevronDown size={11} className={`dl-chevron ${showDownloadMenu ? 'open' : ''}`} />
                                    </button>

                                    {showDownloadMenu && (
                                      <div className="dl-dropdown">
                                        <button className="dl-option" onClick={(e) => handleDownloadVideo(e, v)}>
                                          <Film size={14} />
                                          <div className="dl-option-text">
                                            <span className="dl-option-label">Video</span>
                                            <span className="dl-option-desc">Video with generated audio</span>
                                          </div>
                                        </button>
                                        <button className="dl-option dl-option-stems" onClick={(e) => handleDownloadStems(e, v)}>
                                          <Music2 size={14} />
                                          <div className="dl-option-text">
                                            <span className="dl-option-label">
                                              Stems <span className="dl-free-badge"><Gift size={10} /> Free</span>
                                            </span>
                                            <span className="dl-option-desc">Individual audio tracks</span>
                                          </div>
                                        </button>
                                      </div>
                                    )}
                                  </div>

                                  <button
                                    className={`vc-btn vc-btn-regen ${isRegen ? 'spinning' : ''}`}
                                    onClick={(e) => { e.stopPropagation(); onRegenerateVersion(group.id, i); }}
                                    disabled={isRegen}
                                  >
                                    <RefreshCw size={13} /> {isRegen ? 'Regen…' : 'Regen'}
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Fullscreen overlay */}
      {fullscreenVersion && (
        <div className="video-fullscreen-overlay" onClick={() => setFullscreenVersion(null)}>
          <button className="fullscreen-close" onClick={() => setFullscreenVersion(null)}>
            <X size={22} />
          </button>
          <div className="fullscreen-player" onClick={(e) => e.stopPropagation()}>
            <div className="fs-video-mock" style={{ background: `hsl(${fullscreenVersion.thumbnailSeed * 360}, 18%, 88%)` }}>
              <Play size={56} className="fs-play-icon" />
              <span className="fs-duration">{formatTime(fullscreenVersion.duration)}</span>
            </div>
            <div className="fs-info">
              <span className="fs-name">{fullscreenVersion.name}</span>
              <div className="fs-badges">
                {fullscreenVersion.tracks.map((t) => (
                  <span key={t.id} className="vc-badge" style={{ color: t.color, borderColor: t.color }}>
                    {t.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ── Version Video Player ── */

interface VersionVideoPlayerProps {
  version: GeneratedVersion;
  versionIndex: number;
  onExpand: () => void;
}

const VersionVideoPlayer: React.FC<VersionVideoPlayerProps> = ({ version, onExpand }) => {
  const [playing, setPlaying] = useState(false);

  const togglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPlaying(!playing);
  };

  return (
    <div className="vc-top">
      <div className="vc-video" style={{ background: `hsl(${version.thumbnailSeed * 360}, 18%, 93%)` }}>
        <div className={`vc-video-state ${playing ? 'playing' : ''}`}>
          {playing && (
            <div className="vc-playing-indicator">
              <div className="vc-eq-bar" /><div className="vc-eq-bar" /><div className="vc-eq-bar" /><div className="vc-eq-bar" />
            </div>
          )}
        </div>

        <button className="vc-play-btn" onClick={togglePlay}>
          {playing
            ? <Pause size={20} fill="white" color="white" />
            : <Play size={20} fill="white" color="white" />
          }
        </button>

        <button className="vc-expand-btn" onClick={(e) => { e.stopPropagation(); onExpand(); }}>
          <Maximize2 size={14} />
        </button>

        <span className="vc-duration">{formatTime(version.duration)}</span>
      </div>
    </div>
  );
};


function formatTime(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default OutputPanel;
