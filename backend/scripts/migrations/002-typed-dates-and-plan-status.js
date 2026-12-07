// Migration 002: convert date strings to real dates and the free-text plan state to an enum.
//
// The new backend maps these fields to java.time.LocalDate (stored as midnight UTC) and
// PlanStatus. Run once against the existing database BEFORE starting the new backend:
//
//   mongosh "$MONGODB_URI" --file backend/scripts/migrations/002-typed-dates-and-plan-status.js
//
// Safe to run twice: documents that were already converted are skipped.

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function toUtcDate(value) {
  return ISO_DATE.test(value) ? new Date(value + "T00:00:00Z") : null;
}

// users.date ("yyyy-MM-dd" string) -> users.birthDate (Date)
let users = 0;
db.users.find({ date: { $exists: true } }).forEach((user) => {
  const birthDate = typeof user.date === "string" ? toUtcDate(user.date.trim()) : null;
  const update = { $unset: { date: "" } };
  if (birthDate) update.$set = { birthDate };
  db.users.updateOne({ _id: user._id }, update);
  users++;
});
print(`users: converted ${users} birth date(s)`);

// plans.dayStart / dayEnd (strings) -> Date; plans.planState ("Dang xu ly") -> status ("IN_PROGRESS")
let plans = 0;
db.plans.find({ $or: [{ dayStart: { $type: "string" } }, { dayEnd: { $type: "string" } }, { planState: { $exists: true } }] })
  .forEach((plan) => {
    const set = {};
    if (typeof plan.dayStart === "string") set.dayStart = toUtcDate(plan.dayStart);
    if (typeof plan.dayEnd === "string") set.dayEnd = toUtcDate(plan.dayEnd);
    if (plan.status === undefined) set.status = "IN_PROGRESS";
    db.plans.updateOne({ _id: plan._id }, { $set: set, $unset: { planState: "" } });
    plans++;
  });
print(`plans: converted ${plans} plan(s)`);

// dayplans: add the calendar date (plan.dayStart + N - 1 for "Ngày thứ N"), drop the unused dayPlanState
let days = 0;
db.dayplans.find({ date: { $exists: false } }).forEach((day) => {
  const plan = db.plans.findOne({ _id: ObjectId.isValid(day.planID) ? new ObjectId(day.planID) : day.planID });
  const match = /(\d+)\s*$/.exec(day.dayName || "");
  const set = {};
  if (plan && plan.dayStart instanceof Date && match) {
    set.date = new Date(plan.dayStart.getTime() + (Number(match[1]) - 1) * 24 * 60 * 60 * 1000);
  }
  db.dayplans.updateOne({ _id: day._id }, { $set: set, $unset: { dayPlanState: "" } });
  days++;
});
print(`dayplans: updated ${days} day(s)`);
