import type { CSSProperties } from 'react';
import type { Zone } from '../../domain/zone';

interface ZonePreviewProps {
  zone: Zone;
  onClose: () => void;
}

const headerStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'flex-end',
};

const closeStyle: CSSProperties = {
  border: 0,
  background: 'transparent',
  color: '#6b7280',
  cursor: 'pointer',
  fontSize: '1.25rem',
  lineHeight: 1,
  padding: '0.25rem',
};

const titleStyle: CSSProperties = {
  margin: '0.5rem 0 0',
  fontSize: '1.5rem',
  fontWeight: 700,
  color: '#1f2937',
};

export default function ZonePreview({ zone, onClose }: ZonePreviewProps) {
  return (
    <div style={{ padding: 14, height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={headerStyle}>
        <button type="button" style={closeStyle} onClick={onClose} aria-label="Fermer l'aperçu">
          ×
        </button>
      </div>
      <h2 style={titleStyle}>{zone.nom}</h2>
    </div>
  );
}
