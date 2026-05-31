export const safeParse = (data: string | null, fallback: any) => {
    try {
      if (!data) return fallback;
      const parsed = JSON.parse(data);
      return parsed;
    } catch {
      return fallback;
    }
  };
  
  export const safeStorageGet = (key: string, fallback: any, validator?: (val: any) => boolean) => {
      if (typeof localStorage === 'undefined') return fallback;
      const item = localStorage.getItem(key);
      const parsed = safeParse(item, fallback);
      if (validator && !validator(parsed)) {
          localStorage.removeItem(key);
          return fallback;
      }
      return parsed;
  };
