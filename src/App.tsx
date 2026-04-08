import { useState, useCallback, useRef, useEffect } from 'react';
import './App.css';
import GeneratorConsole from './components/GeneratorConsole';
import OutputPanel from './components/OutputPanel';
import { type TrackLayer, type GeneratedVersion, type GenerationGroup, type GenerationConfig, labelForType, colorForType } from './types';

function makeVersion(config: GenerationConfig, index: number): GeneratedVersion {
  const tracks: TrackLayer[] = config.audioTypes.map((type) => ({
    id: Math.random().toString(36).substr(2, 6),
    type,
    label: labelForType(type),
    volume: config.volume,
    muted: false,
    color: colorForType(type),
  }));
  const now = new Date();
  const dateStr = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')}`;
  const timeStr = now.toLocaleTimeString('en-GB', { hour12: false });
  const createdAt = `${dateStr} ${timeStr}`;

  return {
    id: Math.random().toString(36).substr(2, 9),
    name: config.prompt || `Generation ${index + 1}`,
    duration: config.videoDuration || 30,
    createdAt,
    tracks,
    thumbnailSeed: Math.random(),
  };
}

function App() {
  const [history, setHistory] = useState<GenerationGroup[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);

  const handleGenerate = useCallback((config: GenerationConfig) => {
    setIsGenerating(true);

    setTimeout(() => {
      const now = new Date();
      const dateStr = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')}`;
      const timeStr = now.toLocaleTimeString('en-GB', { hour12: false });
      const createdAt = `${dateStr} ${timeStr}`;

      const group: GenerationGroup = {
        id: Math.random().toString(36).substr(2, 9),
        prompt: config.prompt || 'Untitled generation',
        createdAt,
        versions: [makeVersion(config, 0), makeVersion(config, 1)],
        config,
      };

      setHistory((prev) => [group, ...prev]);
      setIsGenerating(false);
    }, 2500);
  }, []);

  const handleRegenerateVersion = useCallback((groupId: string, versionIndex: number) => {
    const group = history.find((g) => g.id === groupId);
    if (!group) return;

    setHistory((prev) =>
      prev.map((g) => {
        if (g.id !== groupId) return g;
        const newVersions = [...g.versions];
        newVersions[versionIndex] = { ...newVersions[versionIndex], isRegenerating: true };
        return { ...g, versions: newVersions };
      })
    );

    setTimeout(() => {
      setHistory((prev) =>
        prev.map((g) => {
          if (g.id !== groupId) return g;
          const newVersions = [...g.versions];
          newVersions[versionIndex] = makeVersion(g.config, versionIndex);
          return { ...g, versions: newVersions };
        })
      );
    }, 2000);
  }, [history]);

  const handleSwapVersions = useCallback((groupId: string) => {
    setHistory((prev) =>
      prev.map((g) => {
        if (g.id !== groupId) return g;
        return { ...g, versions: [g.versions[1], g.versions[0]] };
      })
    );
  }, []);

  const handleReorderGroups = useCallback((fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;
    setHistory((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  }, []);

  const handleRenameGroup = useCallback((groupId: string, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    setHistory((prev) =>
      prev.map((g) => g.id === groupId ? { ...g, prompt: trimmed } : g)
    );
  }, []);

  useEffect(() => {
    if (history.length > 0 && resultsRef.current) {
      resultsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [history.length]);

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1 className="heading text-gradient">AudioX <span className="foley-text">Foley</span></h1>
        <div className="header-status">
          <div className="status-dot" />
          <span>Engine Online</span>
        </div>
      </header>

      <div className="app-body">
        <aside className="panel-left">
          <div className="panel-left-inner">
            <GeneratorConsole onGenerate={handleGenerate} isGenerating={isGenerating} />
          </div>
        </aside>

        <main className="panel-right" ref={resultsRef}>
          {history.length > 0 ? (
            <OutputPanel
              history={history}
              onRegenerateVersion={handleRegenerateVersion}
              onSwapVersions={handleSwapVersions}
              onReorderGroups={handleReorderGroups}
              onRenameGroup={handleRenameGroup}
            />
          ) : (
            <div className="empty-state">
              <div className="empty-state-icon">
                <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                  <rect x="4" y="12" width="40" height="24" rx="4" stroke="currentColor" strokeWidth="2" strokeDasharray="4 3" />
                  <path d="M20 20l8 4-8 4V20z" fill="currentColor" opacity="0.3" />
                </svg>
              </div>
              <p className="empty-state-title">No generations yet</p>
              <p className="empty-state-desc">Upload a video and generate audio to see results here</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
