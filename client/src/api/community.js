import client from './client';

// building: the id of the building to look at, undefined = the first one
const at = (building) => ({ params: { building } });

// { buildings, building, isManager, isCommittee }
export const getBoard = (building) => client.get('/community', at(building));
// { members, fund }, fund is null unless you are the manager or on the committee
export const getCommittee = (building) => client.get('/community/committee', at(building));

// { notices, issues }
export const getNotices = (building) => client.get('/community/notices', at(building));
// body: { title, body, until }
export const createNotice = (building, body) => client.post('/community/notices', body, at(building));
export const deleteNotice = (building, id) => client.delete(`/community/notices/${id}`, at(building));

export const getComplaints = (building) => client.get('/community/complaints', at(building));
export const getComplaint = (building, id) => client.get(`/community/complaints/${id}`, at(building));
// body: { title, body }
export const createComplaint = (building, body) => client.post('/community/complaints', body, at(building));
export const replyToComplaint = (building, id, text) => client.post(`/community/complaints/${id}/replies`, { text }, at(building));
export const resolveComplaint = (building, id) => client.patch(`/community/complaints/${id}/resolve`, {}, at(building));
export const makeTopic = (building, id) => client.post(`/community/complaints/${id}/topic`, {}, at(building));

// { next, started, past, topics }
export const getMeetings = (building) => client.get('/community/meetings', at(building));
// body: { title, details }
export const suggestTopic = (building, body) => client.post('/community/topics', body, at(building));
// body: { at, place, topics }
export const saveMeeting = (building, body) => client.put('/community/meetings/next', body, at(building));
// body: { decision, actions: [{ what, who, by }] }
export const saveDecision = (building, topicId, body) => client.patch(`/community/topics/${topicId}/decision`, body, at(building));
export const closeMeeting = (building, id, notes) => client.patch(`/community/meetings/${id}/close`, { notes }, at(building));
