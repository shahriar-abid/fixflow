// Member-1: sample requests in different statuses
const Request = require('../modules/requests/request.model');
const Comment = require('../modules/comments/comment.model');
const { Counter } = require('../shared/counter.model');
const { REQUEST_STATUS: S } = require('../shared/constants');

// a date some days before today at a given hour; a negative number is in the future
function ago(days, hour) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, 0, 0, 0);
  return date;
}

// people are keys of data.users, flat is a key of data.flats
// history rows: [status, who, days ago, hour, note]
const requests = [
  {
    code: 'FX-1039', by: 'sabbir', scope: 'flat', flat: '3A',
    category: 'Plumbing', priority: 'Medium', handler: 'manager', billTo: 'occupant',
    title: 'Bathroom drain blocked',
    description: 'Water drains very slowly in the common bathroom and smells.',
    status: S.IN_PROGRESS,
    vendor: 'pipefix', technician: 'rana',
    inspectionAt: ago(13, 11), repairAt: ago(0, 10),
    history: [
      [S.SUBMITTED, 'sabbir', 16, 8, ''],
      [S.APPROVED, 'farhana', 15, 10, ''],
      [S.VENDOR_REQUESTED, 'farhana', 15, 10, 'Sent to PipeFix BD'],
      [S.INSPECTION_SCHEDULED, 'pipefix', 14, 12, 'Rana Mia'],
      [S.QUOTE_PENDING, 'rana', 13, 13, 'Quote posted'],
      [S.REPAIR_SCHEDULED, 'farhana', 12, 10, 'Quote accepted at ৳2,500'],
      [S.IN_PROGRESS, 'rana', 0, 10, 'Pipe section arrived, work started'],
    ],
  },
  {
    code: 'FX-1040', by: 'rahim', scope: 'flat', flat: '5B',
    category: 'Structural', priority: 'Low', handler: 'manager', billTo: 'occupant',
    title: 'Paint the balcony wall',
    description: 'Balcony wall paint is peeling.',
    status: S.REJECTED,
    rejectReason: "Repainting is the flat owner's decision, not a repair. If there is damp behind the paint, describe it and resend.",
    history: [
      [S.SUBMITTED, 'rahim', 15, 20, ''],
      [S.REJECTED, 'farhana', 14, 10, "Repainting is the flat owner's decision, not a repair. If there is damp behind the paint, describe it and resend."],
    ],
  },
  {
    code: 'FX-1041', by: 'hasan', scope: 'flat', flat: '4A',
    category: 'Plumbing', priority: 'Medium', handler: 'manager', billTo: 'occupant',
    title: 'Kitchen tap will not close fully',
    description: 'The kitchen tap keeps dripping even when closed tight.',
    status: S.APPROVED,
    history: [
      [S.SUBMITTED, 'hasan', 14, 19, ''],
      [S.APPROVED, 'farhana', 1, 10, 'Priority kept at Medium'],
    ],
  },
  {
    code: 'FX-1042', by: 'tania', scope: 'flat', flat: '6B',
    category: 'HVAC', priority: 'Medium', handler: 'manager', billTo: 'occupant',
    title: 'Living room AC makes a rattling noise',
    description: 'The indoor unit rattles loudly after running for about ten minutes.',
    status: S.VENDOR_REQUESTED,
    vendor: 'coolair',
    history: [
      [S.SUBMITTED, 'tania', 13, 21, ''],
      [S.APPROVED, 'farhana', 2, 10, ''],
      [S.VENDOR_REQUESTED, 'farhana', 1, 11, 'Sent to CoolAir Solutions'],
    ],
  },
  {
    code: 'FX-1043', by: 'rahim', scope: 'flat', flat: '5B',
    category: 'Electrical', priority: 'Low', handler: 'manager', billTo: 'occupant',
    title: 'Bedroom switch board sparks',
    description: 'Small spark when switching on the bedside lamp.',
    status: S.COMPLETED,
    vendor: 'volt', technician: 'sohel',
    inspectionAt: ago(9, 12), repairAt: ago(7, 12), completedAt: ago(3, 18),
    history: [
      [S.SUBMITTED, 'rahim', 12, 9, ''],
      [S.APPROVED, 'farhana', 12, 11, ''],
      [S.VENDOR_REQUESTED, 'farhana', 12, 11, ''],
      [S.INSPECTION_SCHEDULED, 'volt', 11, 10, ''],
      [S.QUOTE_PENDING, 'sohel', 9, 13, ''],
      [S.REPAIR_SCHEDULED, 'farhana', 9, 15, 'Quote accepted at ৳1,200'],
      [S.IN_PROGRESS, 'sohel', 7, 12, ''],
      [S.PENDING_VERIFICATION, 'sohel', 7, 13, ''],
      [S.COMPLETED, 'rahim', 3, 18, 'Fix confirmed'],
    ],
  },
  {
    code: 'FX-1044', by: 'mitu', scope: 'flat', flat: '9B',
    category: 'Electrical', priority: 'High', handler: 'manager', billTo: 'occupant',
    title: 'Kitchen socket not working',
    description: 'The double socket beside the fridge has no power since yesterday.',
    status: S.INSPECTION_SCHEDULED,
    vendor: 'volt', technician: 'sohel',
    inspectionAt: ago(-1, 11),
    history: [
      [S.SUBMITTED, 'mitu', 10, 9, ''],
      [S.APPROVED, 'farhana', 9, 10, 'Priority kept at High'],
      [S.VENDOR_REQUESTED, 'farhana', 9, 10, 'Sent to Volt Electric Services'],
      [S.INSPECTION_SCHEDULED, 'volt', 1, 15, 'Sohel Rana'],
    ],
  },
  {
    code: 'FX-1045', by: 'rahim', scope: 'flat', flat: '5B',
    category: 'Plumbing', priority: 'Medium', handler: 'manager', billTo: 'occupant',
    title: 'Kitchen sink leaking underneath',
    description: 'Water collects in the cabinet under the sink after every wash.',
    status: S.PENDING_VERIFICATION,
    vendor: 'pipefix', technician: 'rana',
    inspectionAt: ago(5, 15), repairAt: ago(1, 11),
    history: [
      [S.SUBMITTED, 'rahim', 8, 19, ''],
      [S.APPROVED, 'farhana', 7, 10, ''],
      [S.VENDOR_REQUESTED, 'farhana', 7, 10, 'Sent to PipeFix BD'],
      [S.INSPECTION_SCHEDULED, 'pipefix', 7, 13, 'Rana Mia'],
      [S.QUOTE_PENDING, 'rana', 5, 16, 'Quote posted'],
      [S.REPAIR_SCHEDULED, 'farhana', 4, 10, 'Quote accepted at ৳1,800'],
      [S.IN_PROGRESS, 'rana', 1, 11, ''],
      [S.PENDING_VERIFICATION, 'rana', 1, 13, 'P-trap replaced, joints sealed'],
    ],
  },
  {
    code: 'FX-1046', by: 'sabbir', scope: 'common', area: 'Lift',
    category: 'Lift', priority: 'Emergency', handler: 'manager', billTo: 'fund',
    title: 'Lift 1 stops between floors',
    description: 'Lift stopped between 4th and 5th floor twice this week. Door does not open at once.',
    status: S.REPAIR_SCHEDULED,
    vendor: 'lifttech', technician: 'imran',
    inspectionAt: ago(4, 11), repairAt: ago(-2, 10),
    meToo: ['rahim', 'tania', 'hasan', 'mitu'],
    history: [
      [S.SUBMITTED, 'sabbir', 6, 9, ''],
      [S.APPROVED, 'farhana', 6, 10, 'Priority kept at Emergency'],
      [S.VENDOR_REQUESTED, 'farhana', 6, 10, 'Sent to LiftTech Engineering'],
      [S.INSPECTION_SCHEDULED, 'lifttech', 5, 12, 'Imran Kabir'],
      [S.QUOTE_PENDING, 'imran', 4, 15, 'Quote posted'],
      [S.REPAIR_SCHEDULED, 'farhana', 3, 12, 'Quote accepted at ৳16,500 after a counter-offer'],
    ],
  },
  {
    code: 'FX-1047', by: 'rahim', scope: 'flat', flat: '5B',
    category: 'HVAC', priority: 'High', handler: 'payer', billTo: 'occupant',
    title: 'Bedroom AC not cooling',
    description: 'The AC runs and the fan blows, but the air is warm since Thursday night. A small drip of water under the indoor unit.',
    preferredTech: 'Karim from CoolAir fixed it well last time',
    status: S.QUOTE_PENDING,
    vendor: 'coolair', technician: 'karim',
    inspectionAt: ago(2, 16),
    history: [
      [S.SUBMITTED, 'rahim', 4, 21, ''],
      [S.APPROVED, 'farhana', 3, 10, 'Priority kept at High'],
      [S.VENDOR_REQUESTED, 'farhana', 3, 10, 'Sent to CoolAir Solutions; resident prefers Karim'],
      [S.INSPECTION_SCHEDULED, 'coolair', 3, 14, 'Karim Hossain'],
      [S.QUOTE_PENDING, 'karim', 2, 17, 'Quote posted'],
    ],
  },
  {
    code: 'FX-1048', by: 'tania', scope: 'flat', flat: '6B',
    category: 'Electrical', priority: 'Medium', handler: 'manager', billTo: 'occupant',
    title: 'Bathroom light flickering',
    description: 'The tube light in the attached bathroom flickers and sometimes goes off.',
    status: S.SUBMITTED,
    history: [[S.SUBMITTED, 'tania', 0, 8, '']],
  },
  {
    code: 'FX-1049', by: 'mitu', scope: 'common', area: 'Generator',
    category: 'Other', priority: 'Medium', handler: 'manager', billTo: 'fund',
    title: 'Generator very loud and smoky at night',
    description: "During last night's load-shedding the generator made a knocking sound and black smoke came out.",
    status: S.SUBMITTED,
    meToo: ['sabbir'],
    history: [[S.SUBMITTED, 'mitu', 0, 7, '']],
  },
];

// comment rows: [request code, who, text, days ago, hour]
const comments = [
  ['FX-1047', 'rahim', 'I am home after 3 pm on weekdays.', 3, 11],
  ['FX-1047', 'karim', 'Gas pressure is low and the drain pipe is blocked. Details in the quote.', 2, 17],
  ['FX-1046', 'farhana', 'Lift 1 is switched off until the repair. Please use Lift 2.', 6, 11],
];

module.exports = async function seedRequests(data) {
  for (const item of requests) {
    const statusHistory = [];
    for (const [status, who, days, hour, note] of item.history) {
      statusHistory.push({ status, by: data.users[who]._id, note, at: ago(days, hour) });
    }

    const fields = {
      code: item.code,
      reportedBy: data.users[item.by]._id,
      building: data.buildings.greenView._id,
      scope: item.scope,
      area: item.area,
      category: item.category,
      priority: item.priority,
      title: item.title,
      description: item.description,
      preferredTech: item.preferredTech,
      handler: item.handler,
      billTo: item.billTo,
      // the seed writes the status and its history directly, the story is already known
      status: item.status,
      statusHistory,
      rejectReason: item.rejectReason,
      completedAt: item.completedAt,
      // submitted = the first history row
      createdAt: statusHistory[0].at,
    };

    if (item.flat) fields.flat = data.flats[item.flat]._id;
    if (item.vendor) fields.vendor = data.users[item.vendor]._id;
    if (item.technician) fields.technician = data.users[item.technician]._id;
    if (item.inspectionAt) fields.inspectionVisit = { at: item.inspectionAt };
    if (item.repairAt) fields.repairVisit = { at: item.repairAt };
    if (item.meToo) fields.meToo = item.meToo.map((who) => data.users[who]._id);

    data.requests[item.code] = await Request.create(fields);
  }

  await Comment.deleteMany();
  for (const [code, who, text, days, hour] of comments) {
    await Comment.create({
      request: data.requests[code]._id,
      author: data.users[who]._id,
      text,
      createdAt: ago(days, hour),
    });
  }

  // the next new request becomes FX-1050
  await Counter.create({ name: 'request', seq: 49 });
};
