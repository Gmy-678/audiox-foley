# AudioX Foley — Product Requirements Document

## 1. Overview

### 1.1 Product Name
AudioX Foley

### 1.2 One-liner
AI-powered audio generation tool that automatically creates music and sound effects for video content.

### 1.3 Target Users
- Video creators / editors
- Content creators (YouTube, TikTok, short-form video)
- Filmmakers and post-production teams
- Game developers needing quick audio prototyping

### 1.4 Core Value Proposition
Upload a video, describe the audio you want, and get AI-generated multi-track audio (music + sound effects) in seconds — no audio engineering skills required.

---

## 2. Information Architecture

```
AudioX Foley (Single Page App)
├── Header
│   ├── Brand logo ("AudioX Foley")
│   └── Engine status indicator
├── Left Panel — Generator Console (input)
│   ├── Video Upload
│   ├── Prompt + Audio Type + Presets
│   ├── Volume Control
│   └── Generate Button
└── Right Panel — Output (results)
    ├── History Navigation Strip
    ├── Generation Groups (chronological)
    │   └── Version Cards (2 per group)
    │       ├── Video Player
    │       ├── Track Badges + Waveforms
    │       └── Actions (Download / Regen / Studio)
    └── Empty State (when no results)
```

---

## 3. Layout

### 3.1 Two-Column Layout
- **Left panel (50%)**: Generator Console — all input controls
- **Right panel (50%)**: Output Panel — generation results
- Both panels scroll independently
- Left panel content is right-aligned with `max-width: 560px` for readability
- Responsive: collapses to single-column stacked layout below 768px

### 3.2 Header
- Fixed at top, full width
- Left: product name with gradient text
- Right: engine status badge (green dot + "Engine Online")
- Separated from body by a 1px border

---

## 4. Feature Specifications

### 4.1 Video Upload

| Attribute | Specification |
|-----------|---------------|
| Input methods | Drag & drop, file browser (click) |
| Accepted formats | MP4, MOV, AVI, WAV, WebM, MKV |
| Max duration | 120 seconds (2 minutes) |
| Validation | Format check + duration check on metadata load |
| Error display | Inline error bar with icon below drop zone |

**States:**
1. **Empty** — Drop zone with upload icon, instructional text, format hint
2. **Loaded** — Inline video player (16:9, play/pause overlay), file info bar (name, duration, file size), remove button
3. **Error** — Drop zone + red error message

### 4.2 Prompt Input

| Attribute | Specification |
|-----------|---------------|
| Type | Textarea, 3 rows |
| Required | No (optional — guides the AI) |
| Placeholder | "Describe the audio style, mood, or specific sounds you want…" |

#### 4.2.1 Controllable Dimensions

Users can describe any combination of the following dimensions in natural language to guide AI generation. Every dimension is optional — unspecified dimensions are inferred automatically from the video content.

| Dimension | Description | Example Keywords |
|-----------|-------------|-----------------|
| **Mood / Atmosphere** | Overall emotional tone of the audio | tense, warm, melancholic, cheerful, epic, suspenseful, serene, playful |
| **Genre / Style** | Musical genre or style (applies when Music is selected) | orchestral, electronic, lo-fi, jazz, folk, synthwave, hip-hop, rock |
| **Instruments / Timbre** | Specific instruments or timbres to include | piano, violin, acoustic guitar, synth pad, string ensemble, drum machine |
| **Tempo / Rhythm** | Speed and rhythmic feel of the audio | slow, moderate pace, fast-paced, free tempo (no beat), steady 4/4 groove |
| **Sound Effects Scene** | Specific foley or ambient sounds (applies when SFX is selected) | footsteps, rain, thunder, traffic, glass breaking, keyboard typing, wind |
| **Space / Environment** | Spatial quality and acoustic setting | large hall, intimate room, outdoor, underwater, echoing cave |
| **Narrative Arc** | Energy trajectory over the video timeline | quiet intro → build → climax, high energy throughout, tense then calm |
| **Reference Works** | Known film/music style as a reference ("sounds like…") | Hans Zimmer cinematic score, Nils Frahm minimal piano, cyberpunk synth |

#### 4.2.2 Prompt Constraints

- **Empty prompt**: When left blank, the AI relies entirely on video content (visuals, motion rhythm, scene cuts) to infer appropriate audio.
- **Combining dimensions**: Multiple dimensions can be freely combined in a single sentence, e.g. _"Slow melancholic piano melody with light rain ambience, fading out at the end"_.
- **Language**: Supports both English and Chinese input; English is recommended for best results.
- **Length guideline**: 1–3 sentences (roughly 10–80 words) works best. Longer prompts are accepted but may introduce conflicting signals.
- **Conflict resolution**: When the prompt contradicts the selected audio type (e.g., Music is selected but prompt only describes sound effects), the **selected audio type takes precedence** — the AI will do its best to match the prompt intent within the selected type.
- **Out of scope**: The prompt cannot specify exact BPM values, absolute volume levels, or precise timecodes. These are controlled via system parameters or the downstream Studio editor.

### 4.3 Audio Type Selection

Two types available, displayed as compact pill toggle buttons below the prompt textarea:

| Type | Internal Key | Icon |
|------|-------------|------|
| Music | `music` | Music note |
| Sound Effects | `sfx` | Lightning bolt |

- Multi-select (can select both)
- Default: both selected
- At least one must be selected to generate

### 4.4 Context-Aware Preset Prompts

Preset chips appear below the audio type pills. The presets change based on the **combination** of selected audio types — not a simple concatenation.

| Selection | Presets |
|-----------|---------|
| Music only | Cinematic orchestral score · Upbeat electronic background · Gentle piano with birdsong · Lo-fi hip hop beat · Epic trailer music |
| Sound Effects only | Footsteps on gravel · Rain and thunder ambience · Dramatic whoosh and bass hit · Glass breaking · City traffic |
| Music + Sound Effects | Cinematic score with foley footsteps · Upbeat music over city ambience · Piano melody with rain and thunder · Electronic beat with whoosh transitions · Orchestral tension with glass shattering |

Clicking a preset fills the prompt textarea with that text.

### 4.5 Volume Control

| Attribute | Specification |
|-----------|---------------|
| Type | Range slider |
| Range | 0–100% |
| Default | 80% |
| Display | Numeric percentage beside the header |

### 4.6 Generate Button

| Attribute | Specification |
|-----------|---------------|
| Label | "Generate Audio — N track(s)" (dynamic count) |
| Enabled when | Video uploaded AND at least 1 audio type selected AND not currently generating |
| Generating state | Spinner + "Analyzing Video & Generating Audio…" |
| Style | Full-width primary blue, elevated shadow |

**Generation behavior:**
- Each generation produces a **Generation Group** containing **2 versions**
- Each version contains track layers corresponding to selected audio types
- New generations are prepended to the history (most recent first)
- Right panel auto-scrolls to new results

---

## 5. Output Panel

### 5.1 Title Bar
- Icon + "Generation Results"
- Count badge: "N generation(s)"

### 5.2 History Navigation Strip
- Appears when there are 2+ generation groups
- Horizontal row of thumbnail buttons (one per group)
- Each shows: index number, color-coded thumbnail, prompt text (truncated), timestamp
- Click: scrolls to that group (auto-expands if collapsed), highlights briefly (1.5s)

### 5.3 Generation Group

| Component | Description |
|-----------|-------------|
| Drag handle | Grip icon on the left; groups are reorderable via drag & drop |
| Prompt label | Displayed as group title; double-click or pencil icon to rename inline |
| Timestamp | Creation time |
| Collapse chevron | Click header to collapse/expand the version cards |

### 5.4 Version Card

Each group contains 2 version cards displayed in a 2-column grid.

**Video player area:**
- Color-coded background (deterministic from seed)
- Play/pause button (hover to reveal)
- Expand button (top-right, hover to reveal) → opens fullscreen overlay
- Duration badge (bottom-right)
- Playing state: animated EQ bars indicator

**Card body:**
- Version label ("Version 1", "Version 2")
- Track type badges (color-coded: Music = blue, SFX = orange)
- Mini waveform visualization per track
- Action buttons row

**Drag & drop:**
- Versions within a group can be swapped by dragging

### 5.5 Version Actions

Three action buttons per version card:

#### 5.5.1 Download (Dropdown)
Click to open an upward dropdown with two options:

| Option | Icon | Description | Badge |
|--------|------|-------------|-------|
| Video | Film | "Video with generated audio" | — |
| Stems | Music | "Individual audio tracks" | **Free** (orange, limited-time) |

- Dropdown closes on outside click
- Chevron rotates when open

#### 5.5.2 Regen
- Regenerates that specific version (not the whole group)
- Shows spinning icon during regeneration
- Card becomes semi-transparent and non-interactive during regen

#### 5.5.3 Studio
- Opens external link (main site studio page) in a new tab
- URL: `https://studio.audiox.com`

### 5.6 Fullscreen Overlay
- Click expand button on any version → fullscreen video player
- Dark backdrop with blur
- Close button (top-right)
- Shows video name and track type badges below player

### 5.7 Empty State
- Centered in right panel when no generations exist
- Dashed video icon
- "No generations yet"
- "Upload a video and generate audio to see results here"

---

## 6. Data Model

```typescript
type AudioType = 'music' | 'sfx';

interface GenerationConfig {
  audioTypes: AudioType[];
  prompt: string;
  volume: number;
  videoFile: File | null;
  videoDuration: number;
}

interface TrackLayer {
  id: string;
  type: AudioType;
  label: string;       // "Music" | "Sound Effects"
  volume: number;
  muted: boolean;
  color: string;       // "#007AFF" (music) | "#FF9500" (sfx)
}

interface GeneratedVersion {
  id: string;
  name: string;
  duration: number;
  createdAt: string;
  tracks: TrackLayer[];
  thumbnailSeed: number;
  isRegenerating?: boolean;
}

interface GenerationGroup {
  id: string;
  prompt: string;       // editable (rename)
  createdAt: string;
  versions: GeneratedVersion[];  // always 2
  config: GenerationConfig;
}
```

---

## 7. Interactions Summary

| Interaction | Behavior |
|-------------|----------|
| Drag video onto drop zone | Validates and loads video |
| Click drop zone | Opens file browser |
| Toggle audio type pill | Adds/removes type, updates preset chips |
| Click preset chip | Fills prompt textarea |
| Click Generate | Creates 2 versions, prepends to history |
| Click group header | Collapses/expands version cards |
| Double-click group prompt | Enters inline rename mode |
| Drag group handle | Reorders generation groups |
| Drag version card | Swaps versions within the group |
| Click Download | Opens dropdown (Video / Stems) |
| Click Regen | Regenerates that specific version |
| Click Studio | Opens external studio page |
| Click expand on video | Opens fullscreen overlay |
| Click history strip item | Scrolls to + highlights that group |

---

## 8. Visual Design

### 8.1 Design Language
- Clean, minimal, Apple-inspired (SF-style rounded cards, subtle shadows)
- Primary color: `#007AFF` (system blue)
- Font: Inter, system fallbacks
- Light theme with `#F5F5F7` background

### 8.2 Color System

| Token | Value | Usage |
|-------|-------|-------|
| `--primary` | `#007AFF` | Buttons, active states, Music track |
| `--bg-main` | `#F5F5F7` | Page background |
| `--bg-surface` | `#FFFFFF` | Card backgrounds |
| `--text-main` | `#1C1C1E` | Primary text |
| `--text-muted` | `#8E8E93` | Secondary text |
| Music color | `#007AFF` | Track badges, waveforms |
| SFX color | `#FF9500` | Track badges, waveforms |
| Free badge | `#FF6B00` on `#FFF3E6` | Limited-time free indicator |

### 8.3 Component Hierarchy (visual weight)
1. **Video upload** — highest prominence (largest card)
2. **Prompt** — second prominence (textarea + presets)
3. **Audio type** — subtly placed as pills within the prompt section
4. **Volume** — compact inline slider
5. **Generate button** — strong CTA at bottom

---

## 9. Technical Stack

| Layer | Technology |
|-------|-----------|
| Framework | React 19 + TypeScript |
| Build | Vite 5 |
| Icons | lucide-react |
| Styling | CSS (custom properties, no CSS-in-JS) |
| State | React useState/useCallback (no external state lib) |
| Deployment | Vercel (static) |

---

## 10. Responsive Behavior

| Breakpoint | Layout |
|------------|--------|
| > 768px | Side-by-side two-column (50/50) |
| ≤ 768px | Stacked single-column (console on top, results below) |

---

## 11. Future Considerations

- Backend API integration for actual AI audio generation
- User authentication and project persistence
- Audio waveform playback with real audio data
- Studio page deep-linking with version/project context
- Batch generation queue
- Custom audio type creation
- Export presets / templates
- Collaborative sharing of generation results
