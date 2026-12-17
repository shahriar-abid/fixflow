// notices, a complaint and topics for the next meeting
const Complaint = require('../modules/community/complaint.model');
const Meeting = require('../modules/community/meeting.model');
const Notice = require('../modules/community/notice.model');
const Topic = require('../modules/community/topic.model');

const DAY_MS = 24 * 60 * 60 * 1000;

module.exports = async function seedCommunity(data) {
  await Promise.all([Complaint, Meeting, Notice, Topic].map((model) => model.deleteMany()));

  const building = data.buildings.greenView._id;
  const { farhana, rahim, sabbir, tania } = data.users;

  await Notice.create({
    building, title: 'Water off this Friday', body: 'The roof tank is cleaned from 10 am to 2 pm. Please store some water.',
    until: new Date(Date.now() + 7 * DAY_MS), createdBy: farhana._id,
  });
  await Complaint.create({
    building, by: tania._id, title: 'Loud music after midnight', body: 'There is loud music on the 7th floor almost every weekend.',
    status: 'Manager replied', thread: [{ by: farhana._id, text: 'Thank you for telling me. I will speak to them this week.' }],
  });
  await Topic.create([
    { building, title: 'Parking rules for visitors', details: 'Visitors often block the gate in the evening.', suggestedBy: rahim._id },
    { building, title: 'Solar panels on the roof', suggestedBy: sabbir._id },
  ]);
  console.log('Seeded: a notice, a complaint and 2 topics');
};
