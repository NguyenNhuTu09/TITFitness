// Migration 001: store every user email trimmed and lower-case.
//
// Login now looks users up by the normalized email, and a unique index is created on users.email.
// Run once against the existing database BEFORE starting the new backend:
//
//   mongosh "$MONGODB_URI" --file backend/scripts/migrations/001-normalize-user-emails.js
//
// The script stops without changing anything if two accounts would end up with the same email.

const users = db.getCollection("users");

const duplicates = users.aggregate([
  { $match: { email: { $type: "string" } } },
  { $group: { _id: { $toLower: { $trim: { input: "$email" } } }, count: { $sum: 1 }, ids: { $push: "$_id" } } },
  { $match: { count: { $gt: 1 } } },
]).toArray();

if (duplicates.length > 0) {
  print("Duplicate emails found, resolve them manually first:");
  printjson(duplicates);
  quit(1);
}

let updated = 0;
users.find({ email: { $type: "string" } }).forEach((user) => {
  const normalized = user.email.trim().toLowerCase();
  if (normalized !== user.email) {
    users.updateOne({ _id: user._id }, { $set: { email: normalized } });
    updated++;
  }
});

print(`Normalized ${updated} email(s).`);
