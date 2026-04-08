import React from 'react';
import { History, Download, Trash2, Headphones, Sparkles, ExternalLink, MoreVertical } from 'lucide-react';
import './HistoryPanel.css';
interface GeneratedTrack { id: string; name: string; duration: number; type: string; createdAt: string; date: string; }

interface HistoryPanelProps {
  activeTrack: GeneratedTrack | null;
  onSelectTrack: (track: GeneratedTrack) => void;
}

const HistoryPanel: React.FC<HistoryPanelProps> = ({ activeTrack, onSelectTrack }) => {
  // Mock history state
  const [history, setHistory] = React.useState<GeneratedTrack[]>([
    { id: '1', name: 'Footsteps on snow', duration: 4, date: '10:42 AM' },
    { id: '2', name: 'Distant thunder', duration: 10, date: '10:15 AM' }
  ]);

  const [menuOpenId, setMenuOpenId] = React.useState<string | null>(null);

  // Merge the ephemeral activeTrack into history mockup display if it's new
  const displayHistory = activeTrack && !history.find(t => t.id === activeTrack.id)
    ? [activeTrack, ...history]
    : history;

  const handleAction = (e: React.MouseEvent, actionName: string, id: string) => {
    e.stopPropagation();
    if (actionName === 'delete') {
      setHistory(history.filter(t => t.id !== id));
    } else {
      console.log(`Action [${actionName}] triggered on track ${id}`);
    }
    setMenuOpenId(null);
  };

  const toggleMenu = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setMenuOpenId(menuOpenId === id ? null : id);
  }

  return (
    <div className="history-panel">
      <div className="sticky-header">
        <h2 className="heading text-gradient" style={{ display: 'flex', alignItems: 'center', gap: '8px'}}>
          <History size={20} /> History
        </h2>
      </div>

      <div className="history-list">
        {displayHistory.map((track) => (
          <div 
            key={track.id} 
            className={`history-item ${activeTrack?.id === track.id ? 'active' : ''}`}
            onClick={() => onSelectTrack(track)}
          >
            <div className="item-main">
              <div className="item-icon">
                <Headphones size={14} />
              </div>
              <div className="item-details">
                <h4>{track.name}</h4>
                <span className="item-meta">{track.date} • {track.duration}s</span>
              </div>
              
              <div className="item-menu-trigger">
                <button className="icon-btn" onClick={(e) => toggleMenu(e, track.id)}>
                  <MoreVertical size={16} />
                </button>
                
                {/* Popover Menu Suno-style */}
                {menuOpenId === track.id && (
                  <div className="action-menu-popover glass-panel">
                    <button onClick={(e) => handleAction(e, 'studio', track.id)} className="menu-btn">
                      <ExternalLink size={14}/> Open in Studio 
                      <span className="badge-new">New</span>
                    </button>
                    <button onClick={(e) => handleAction(e, 'regenerate', track.id)} className="menu-btn">
                      <Sparkles size={14}/> Regenerate
                    </button>
                    <button onClick={(e) => handleAction(e, 'download', track.id)} className="menu-btn">
                      <Download size={14}/> Download
                    </button>
                    <hr/>
                    <button onClick={(e) => handleAction(e, 'delete', track.id)} className="menu-btn text-danger">
                      <Trash2 size={14}/> Delete
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
        {displayHistory.length === 0 && (
          <div className="empty-history">
            No generated sounds yet.
          </div>
        )}
      </div>
    </div>
  );
};

export default HistoryPanel;
