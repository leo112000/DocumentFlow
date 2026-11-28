import { useEffect, useState } from 'react';

/**
 * Hook làm trễ việc cập nhật giá trị (debounce), giúp giảm số lần gọi API khi người dùng gõ tìm kiếm.
 * @param value Giá trị cần debounce (thường là từ khóa tìm kiếm)
 * @param delay Thời gian trễ tính bằng mili-giây (mặc định 400ms)
 * @returns Giá trị sau khi đã debounce
 */
export function useDebounce<T>(value: T, delay = 400): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(timer);
    };
  }, [value, delay]);

  return debouncedValue;
}

export default useDebounce;
