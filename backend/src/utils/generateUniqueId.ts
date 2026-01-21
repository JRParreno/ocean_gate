export const generateUniqueId = (): string => {
  const timestamp = Date.now().toString(36);
  const randomStr = Math.random().toString(36).substring(2, 9);
  return `SF-${timestamp}-${randomStr}`.toUpperCase();
};

