const { REQUEST_STATUS } = require('../../shared/constants');
const Request = require('../requests/request.model');

const kinds = ['inspection', 'repair'];
const removed = [REQUEST_STATUS.CANCELLED, REQUEST_STATUS.REJECTED];

function assignedJobs(technician) {
  return Request.find({ technician })
    .select('code title status priority technician building flat scope area floor inspectionVisit repairVisit')
    .populate('building', 'name address')
    .populate('flat', 'no');
}

async function getTasks(technician) {
  const requests = await assignedJobs(technician._id);
  const visits = [];
  for (const job of requests) {
    for (const kind of kinds) {
      const visit = job[`${kind}Visit`];
      if (!visit?.at || removed.includes(job.status)) continue;
      visits.push({
        request: job._id, code: job.code, title: job.title, priority: job.priority, status: job.status,
        kind, at: visit.at, endAt: visit.endAt, location: locationOf(job),
      });
    }
  }
  visits.sort((a, b) => a.at - b.at);
  return { visits };
}

function locationOf(job) {
  const place = job.scope === 'flat' ? `Flat ${job.flat?.no}` : [job.area, job.floor && `Floor ${job.floor}`].filter(Boolean).join(', ');
  return [job.building?.name, place, job.building?.address].filter(Boolean).join(' · ');
}

module.exports = { getTasks };
