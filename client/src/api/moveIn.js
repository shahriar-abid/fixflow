import client from './client';

// resident: { flat, assets, check }, check is null until it is sent
export const getMyMoveIn = () => client.get('/move-in/mine');
// formData: "items" and "newItems" as JSON text, photos as "item-<asset id>" and "new-<position>"
export const sendMoveIn = (formData) => client.post('/move-in', formData);

// manager and owner of the flat
export const getFlatChecks = (flatId) => client.get(`/move-in/flat/${flatId}`);
// decision: Approved or Rejected
export const answerNewItem = (checkId, itemId, decision) => client.patch(`/move-in/${checkId}/new-items/${itemId}`, { decision });
