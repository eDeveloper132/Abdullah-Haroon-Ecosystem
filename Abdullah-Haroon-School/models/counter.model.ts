import mongoose, { Schema, type ClientSession, type Model } from "mongoose";

export interface ICounter {
  _id: string;
  seq: number;
}

const CounterSchema = new Schema<ICounter>(
  {
    _id: { type: String, required: true },
    seq: { type: Number, required: true, default: 0 },
  },
  {
    collection: "system_counters",
    versionKey: false,
  }
);

export const Counter: Model<ICounter> =
  (mongoose.models.Counter as Model<ICounter>) ||
  mongoose.model<ICounter>("Counter", CounterSchema);

/**
 * Atomically claim the one-time bootstrap administrator creation lock.
 * Returns true ONLY for the first caller that creates the lock document.
 */
export async function claimBootstrapAdminLock(): Promise<boolean> {
  const existing = await Counter.findOneAndUpdate(
    { _id: "AUTH_BOOTSTRAP_ADMIN" },
    { $setOnInsert: { seq: 1 } },
    { upsert: true, new: false }
  ).lean();
  return existing === null;
}

/**
 * Release the bootstrap admin lock if initial admin user creation failed before any user existed.
 */
export async function releaseBootstrapAdminLock(): Promise<void> {
  await Counter.deleteOne({ _id: "AUTH_BOOTSTRAP_ADMIN" });
}

/**
 * Acquire a serialized transaction write-lock on the admin-access invariant document.
 * Prevents snapshot-isolation write-skew when two administrators attempt concurrent demotions.
 */
export async function acquireAdminAccessGuardLock(
  session?: ClientSession
): Promise<void> {
  await Counter.findOneAndUpdate(
    { _id: "AUTH_ADMIN_ACCESS_GUARD" },
    { $inc: { seq: 1 } },
    { upsert: true, new: true, ...(session ? { session } : {}) }
  );
}

/**
 * Extract the trailing numeric sequence from formatted IDs like:
 * VCH-202612-001, REC-202612-1042, SAL-202612-015, EXP-202612-003, TCH-024.
 */
export function extractNumericSuffix(formattedId: unknown): number {
  if (typeof formattedId !== "string") return 0;
  const parts = formattedId.trim().split("-");
  const last = parts[parts.length - 1] || "";
  const num = Number.parseInt(last, 10);
  return Number.isFinite(num) && num > 0 ? num : 0;
}

/**
 * Find the true numeric maximum suffix across existing documents for a prefix
 * without falling victim to lexicographic string sort ("999" > "1000").
 */
export async function findTrueMaxSuffix(
  model: mongoose.Model<any>,
  fieldName: string,
  prefixRegex: RegExp,
  session?: ClientSession
): Promise<number> {
  const query = model
    .find({ [fieldName]: prefixRegex })
    .select({ [fieldName]: 1, _id: 0 })
    .lean();

  if (session) {
    query.session(session);
  }

  const docs = await query;
  let maxSeq = 0;
  for (const doc of docs) {
    const seq = extractNumericSuffix(doc[fieldName]);
    if (seq > maxSeq) maxSeq = seq;
  }
  return maxSeq;
}

/**
 * Ensure counter high-water mark is at least `existingMax` (for seamless rollout
 * onto existing production databases with pre-existing sequential documents).
 */
async function ensureCounterFloor(
  key: string,
  existingMax: number,
  session?: ClientSession
): Promise<void> {
  if (existingMax <= 0) return;
  await Counter.findOneAndUpdate(
    { _id: key },
    { $max: { seq: existingMax } },
    { upsert: true, ...(session ? { session } : {}) }
  );
}

/**
 * Atomically allocate the next single sequential number for `key`.
 */
export async function getNextSequence(
  key: string,
  existingMaxFloor: number = 0,
  session?: ClientSession
): Promise<number> {
  await ensureCounterFloor(key, existingMaxFloor, session);
  const doc = await Counter.findOneAndUpdate(
    { _id: key },
    { $inc: { seq: 1 } },
    { upsert: true, new: true, ...(session ? { session } : {}) }
  ).lean();
  return doc?.seq ?? 1;
}

/**
 * Atomically reserve a contiguous block of `count` sequential numbers for batch operations.
 * Returns the starting sequence number (inclusive).
 */
export async function reserveSequenceBlock(
  key: string,
  count: number,
  existingMaxFloor: number = 0,
  session?: ClientSession
): Promise<number> {
  if (count <= 0) return 0;
  await ensureCounterFloor(key, existingMaxFloor, session);
  const doc = await Counter.findOneAndUpdate(
    { _id: key },
    { $inc: { seq: count } },
    { upsert: true, new: true, ...(session ? { session } : {}) }
  ).lean();
  const endSeq = doc?.seq ?? count;
  return endSeq - count + 1;
}
