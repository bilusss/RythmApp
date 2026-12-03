import { useRef, useState } from 'react';

/**
 * A settings switch backed by a system permission: it turns on only once `request()` grants it.
 * 'unsupported' (no such feature on this platform) still saves the account setting.
 */
export function usePermissionSwitch(setValue, request) {
  const [refusal, setRefusal] = useState(null); // 'denied' | 'blocked' | 'unsupported' | null
  const asking = useRef(false);

  const toggle = async (next) => {
    if (asking.current) return;
    setRefusal(null);
    if (!next) {
      setValue(false);
      return;
    }
    asking.current = true;
    try {
      const result = await request();
      if (result === 'granted' || result === 'unsupported') setValue(true);
      if (result !== 'granted') setRefusal(result);
    } finally {
      asking.current = false;
    }
  };

  return { refusal, toggle };
}
