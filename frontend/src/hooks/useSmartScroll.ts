import { useEffect, useRef, useState } from 'react';

interface UseSmartScrollOptions {
  threshold?: number;
  forceShow?: boolean;
}

/**
 * Lắng nghe sự kiện scroll qua requestAnimationFrame:
 * - Vuốt xuống -> ẩn thanh đáy
 * - Vuốt lên hoặc gần đầu trang (<= threshold) -> hiện lại mượt mà
 */
export function useSmartScroll({ threshold = 40, forceShow = false }: UseSmartScrollOptions = {}): boolean {
  const [visible, setVisible] = useState(true);
  const lastScrollY = useRef(0);
  const ticking = useRef(false);

  useEffect(() => {
    const handleScroll = () => {
      if (ticking.current) return;
      ticking.current = true;

      window.requestAnimationFrame(() => {
        const currentY = window.scrollY || document.documentElement.scrollTop || 0;
        if (currentY <= threshold) {
          setVisible(true);
        } else if (currentY > lastScrollY.current + 6) {
          setVisible(false);
        } else if (currentY < lastScrollY.current - 6) {
          setVisible(true);
        }
        lastScrollY.current = currentY;
        ticking.current = false;
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [threshold]);

  return forceShow || visible;
}
