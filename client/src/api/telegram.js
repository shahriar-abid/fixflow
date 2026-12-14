import client from './client';

// Member-1

// returns { url }: the bot link with a one-time code
export const createTelegramLink = () => client.post('/telegram/link');

// returns { enabled, linked }
export const getTelegramStatus = () => client.get('/telegram/status');

export const unlinkTelegram = () => client.delete('/telegram/link');
