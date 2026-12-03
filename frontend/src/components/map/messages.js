export const isTilesError = (data) => {
  try {
    return JSON.parse(data).type === 'rytm:tiles-error';
  } catch {
    return false;
  }
};
