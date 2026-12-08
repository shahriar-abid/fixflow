import client from './client';

// Member-1

export const getComments = (requestId) => client.get(`/comments/${requestId}`);
export const addComment = (requestId, text) => client.post(`/comments/${requestId}`, { text });
