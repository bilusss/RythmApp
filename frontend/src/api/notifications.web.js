// Local scheduled notifications exist only in the phone app.
export const ensurePermission = async () => 'unsupported';
export const hasPermission = async () => false;
export const syncSchedule = async () => 0;
export const cancelSchedule = async () => {};
export const sendTestNotification = async () => false;
export const subscribeToTaps = () => () => {};
