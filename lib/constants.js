export const COLLAR_TYPES = ["WC", "BC"];
export const COLLAR_LABELS = {
   WC: "WC (White Collar)",
   BC: "BC (Blue Collar)",
};

export const DEFAULT_CLIENTS = [
   { id: "simens", name: "Simens", type: "client" },
   {
      id: "camber-electromechanical",
      name: "Camber Electromechanical",
      type: "client",
   },
   { id: "camber-oil-field", name: "Camber Oil Field", type: "client" },
   { id: "baker-hughes", name: "Baker Hughes", type: "client" },
   { id: "hitachi", name: "Hitachi", type: "client" },
   { id: "yokogawa", name: "Yokogawa", type: "client" },
   { id: "hemitto", name: "Hemitto", type: "client" },
   { id: "axxon-engineering", name: "Axxon Engineering", type: "client" },
   {
      id: "axxon-hr-solutions-internal",
      name: "Axxon HR Solutions (Internal)",
      type: "internal",
   },
];

export const INTERNAL_RECRUITERS = [
   { id: "mathew-pc", name: "Mathew PC", designation: "Recruiter" },
   { id: "freedy-paulose", name: "Freedy Paulose", designation: "Recruiter" },
   { id: "athira-k-balan", name: "Athira K Balan", designation: "Recruiter" },
   {
      id: "rajesh-bhupathi",
      name: "Rajesh Bhupathi",
      designation: "Admin & Recruiter",
   },
];

export const V2_AGENCIES = [
   ["cansun", "Cansun"],
   ["hirelink", "Hirelink"],
   ["pathfinders", "Pathfinders"],
   ["job-n-tree", "Job N Tree"],
   ["en-international", "EN International"],
   ["al-humaid-hr", "Al Humaid HR Consultancy"],
];

export const STATUSES = [
   "Submission",
   "Interview requested",
   "Interview scheduled",
   "Interview completed – Salary confirmation pending",
   "Interview Rejected",
   "Offer requested",
   "Offer accepted",
   "Offer Declined",
   "Serving Notice Period",
   "Visa Applied",
   "Awaiting Ticket",
   "Travel date",
   "Pickup Allocation",
   "Joined",
   "Backout / Dropped",
];

export const FINAL_STATUSES = [
   "Interview Rejected",
   "Offer Declined",
   "Joined",
   "Backout / Dropped",
];

export const REASON_REQUIRED_STATUSES = [
   "Interview Rejected",
   "Offer Declined",
   "Backout / Dropped",
];

// Agencies can upload BGV documents before Offer accepted (from Interview requested onward)
export const BGV_UNLOCKED_STATUSES = [
   "Interview requested",
   "Interview scheduled",
   "Interview completed – Salary confirmation pending",
   "Offer requested",
   "Offer accepted",
   "Serving Notice Period",
   "Visa Applied",
   "Awaiting Ticket",
   "Travel date",
   "Pickup Allocation",
   "Joined",
];

export const STATUS_GROUPS = {
   all: STATUSES,
   submission: ["Submission"],
   interviews: [
      "Interview requested",
      "Interview scheduled",
      "Interview completed – Salary confirmation pending",
   ],
   paperworks: ["Offer requested"],
   offerNotice: ["Offer accepted", "Serving Notice Period"],
   mobilization: [
      "Visa Applied",
      "Awaiting Ticket",
      "Travel date",
      "Pickup Allocation",
   ],
   onboardingAll: [
      "Offer accepted",
      "Serving Notice Period",
      "Visa Applied",
      "Awaiting Ticket",
      "Travel date",
      "Pickup Allocation",
      "Joined",
   ],
   joined: ["Joined"],
   dropped: ["Interview Rejected", "Offer Declined", "Backout / Dropped"],
};

export const STATUS_GROUP_LABELS = {
   all: "All statuses",
   submission: "Submission",
   interviews: "Interviews",
   paperworks: "Paperworks (Offer requested)",
   offerNotice: "Offer accepted & Notice",
   mobilization: "Mobilization (Visa / Ticket / Travel / Pickup)",
   onboardingAll: "All Onboarding (Offer accepted → Joined)",
   joined: "Joined",
   dropped: "Rejected / Declined / Backout",
};

export const NEXT_STATUS = {
   Submission: [
      "Interview requested",
      "Interview scheduled",
      "Interview Rejected",
      "Backout / Dropped",
   ],
   "Interview requested": [
      "Interview scheduled",
      "Interview completed – Salary confirmation pending",
      "Interview Rejected",
      "Backout / Dropped",
   ],
   "Interview scheduled": [
      "Interview completed – Salary confirmation pending",
      "Interview Rejected",
      "Backout / Dropped",
   ],
   "Interview completed – Salary confirmation pending": [
      "Offer requested",
      "Interview Rejected",
      "Backout / Dropped",
   ],
   "Interview Rejected": [],
   "Offer requested": ["Offer accepted", "Offer Declined", "Backout / Dropped"],
   "Offer accepted": [
      "Serving Notice Period",
      "Visa Applied",
      "Awaiting Ticket",
      "Travel date",
      "Pickup Allocation",
      "Joined",
      "Backout / Dropped",
   ],
   "Offer Declined": [],
   "Serving Notice Period": [
      "Visa Applied",
      "Awaiting Ticket",
      "Travel date",
      "Pickup Allocation",
      "Joined",
      "Backout / Dropped",
   ],
   "Visa Applied": [
      "Awaiting Ticket",
      "Travel date",
      "Pickup Allocation",
      "Joined",
      "Backout / Dropped",
   ],
   "Awaiting Ticket": [
      "Travel date",
      "Pickup Allocation",
      "Joined",
      "Backout / Dropped",
   ],
   "Travel date": ["Pickup Allocation", "Joined", "Backout / Dropped"],
   "Pickup Allocation": ["Joined", "Backout / Dropped"],
   Joined: [],
   "Backout / Dropped": [],
};

// Stage-specific extra metadata required or optional on status update
export const STAGE_FIELDS = {
   "Interview scheduled": {
      required: ["interviewDate"],
      fields: ["interviewDate", "interviewMode"],
   },
   "Interview completed – Salary confirmation pending": {
      required: [],
      fields: ["expectedSalary"],
   },
   "Offer requested": {
      required: [],
      fields: ["offeredSalary"],
   },
   "Serving Notice Period": {
      required: ["expectedJoiningDate"],
      fields: ["expectedJoiningDate"],
   },
   "Visa Applied": {
      required: [],
      fields: ["visaRef"],
   },
   "Awaiting Ticket": {
      required: [],
      fields: ["ticketStatus"],
   },
   "Travel date": {
      required: ["travelDate"],
      fields: ["travelDate"],
   },
   "Pickup Allocation": {
      required: ["pickupDetails"],
      fields: ["pickupDetails"],
   },
   Joined: {
      required: [],
      fields: ["joinedDate"],
   },
};

export const DOC_TYPES = [
   "Resume",
   "Passport Copy",
   "ID Proof",
   "Address Proof",
   "Education",
   "Employment",
   "Visa Copy",
   "Ticket Copy",
   "Police Verification",
   "Other",
];

export const isOverdue = (a) =>
   a.status === "Invited" &&
   !!a.responseDeadline &&
   new Date(a.responseDeadline + "T23:59:59") < new Date();
