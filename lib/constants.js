export const STATUSES = [
   "Submitted",
   "Shortlisted",
   "Interview",
   "Offered",
   "Joined",
   "Rejected",
];
export const CATEGORIES = [
   "Electrician",
   "Plumber",
   "Developer",
   "Driver",
   "Other",
];

export const DOC_TYPES = [
   "Resume",
   "ID Proof",
   "Address Proof",
   "Education",
   "Employment",
   "Police Verification",
   "Other",
];

export const isOverdue = (a) =>
   a.status === "Invited" &&
   !!a.responseDeadline &&
   new Date(a.responseDeadline + "T23:59:59") < new Date();
