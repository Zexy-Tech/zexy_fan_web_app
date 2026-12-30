const getApiBaseUrl = () => {
  const url = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.zexy.live';
  return url.replace(/\/+$/, '');
};

export const ENV = {
  API_BASE_URL: getApiBaseUrl(),
  IS_MOCK: process.env.NEXT_PUBLIC_USE_MOCK === 'true' || false,
} as const;
