import React, { useEffect, useRef } from 'react';
import { isTilesError } from './messages';

export default function MapView({ html, onTilesError }) {
  const frame = useRef(null);

  useEffect(() => {
    const listen = (event) => {
      if (event.source === frame.current?.contentWindow && isTilesError(event.data)) onTilesError();
    };
    window.addEventListener('message', listen);
    return () => window.removeEventListener('message', listen);
  }, [onTilesError]);

  return (
    <iframe
      ref={frame}
      title="Mapa miejsc"
      srcDoc={html}
      // Same origin is needed so tile requests carry a Referer; the document only holds our code.
      sandbox="allow-scripts allow-same-origin allow-popups"
      style={{ border: 0, width: '100%', height: '100%' }}
    />
  );
}
