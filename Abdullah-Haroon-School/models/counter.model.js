import mongoose, { Schema } from "mongoose";
const CounterSchema = new Schema({
    _id: { type: String, required: true },
    seq: { type: Number, required: true, default: 0 },
}, {
    collection: "system_counters",
    versionKey: false,
});
export const Counter = mongoose.models.Counter ||
    mongoose.model("Counter", CounterSchema);
/**
 * Atomically claim the one-time bootstrap administrator creation lock.
 * Returns true ONLY for the first caller that creates the lock document.
 */
export async function claimBootstrapAdminLock() {
    const existing = await Counter.findOneAndUpdate({ _id: "AUTH_BOOTSTRAP_ADMIN" }, { $setOnInsert: { seq: 1 } }, { upsert: true, new: false }).lean();
    return existing === null;
}
/**
 * Release the bootstrap admin lock if initial admin user creation failed before any user existed.
 */
export async function releaseBootstrapAdminLock() {
    await Counter.deleteOne({ _id: "AUTH_BOOTSTRAP_ADMIN" });
}
/**
 * Acquire a serialized transaction write-lock on the admin-access invariant document.
 * Prevents snapshot-isolation write-skew when two administrators attempt concurrent demotions.
 */
export async function acquireAdminAccessGuardLock(session) {
    await Counter.findOneAndUpdate({ _id: "AUTH_ADMIN_ACCESS_GUARD" }, { $inc: { seq: 1 } }, { upsert: true, new: true, ...(session ? { session } : {}) });
}
/**
 * Extract the trailing numeric sequence from formatted IDs like:
 * VCH-202612-001, REC-202612-1042, SAL-202612-015, EXP-202612-003, TCH-024.
 */
export function extractNumericSuffix(formattedId) {
    if (typeof formattedId !== "string")
        return 0;
    const parts = formattedId.trim().split("-");
    const last = parts[parts.length - 1] || "";
    const num = Number.parseInt(last, 10);
    return Number.isFinite(num) && num > 0 ? num : 0;
}
/**
 * Find the true numeric maximum suffix across existing documents for a prefix
 * without falling victim to lexicographic string sort ("999" > "1000").
 */
export async function findTrueMaxSuffix(model, fieldName, prefixRegex, session) {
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
        if (seq > maxSeq)
            maxSeq = seq;
    }
    return maxSeq;
}
/**
 * Ensure counter high-water mark is at least `existingMax` (for seamless rollout
 * onto existing production databases with pre-existing sequential documents).
 */
async function ensureCounterFloor(key, existingMax, session) {
    if (existingMax <= 0)
        return;
    await Counter.findOneAndUpdate({ _id: key }, { $max: { seq: existingMax } }, { upsert: true, ...(session ? { session } : {}) });
}
/**
 * Atomically allocate the next single sequential number for `key`.
 */
export async function getNextSequence(key, existingMaxFloor = 0, session) {
    await ensureCounterFloor(key, existingMaxFloor, session);
    const doc = await Counter.findOneAndUpdate({ _id: key }, { $inc: { seq: 1 } }, { upsert: true, new: true, ...(session ? { session } : {}) }).lean();
    return doc?.seq ?? 1;
}
/**
 * Atomically reserve a contiguous block of `count` sequential numbers for batch operations.
 * Returns the starting sequence number (inclusive).
 */
export async function reserveSequenceBlock(key, count, existingMaxFloor = 0, session) {
    if (count <= 0)
        return 0;
    await ensureCounterFloor(key, existingMaxFloor, session);
    const doc = await Counter.findOneAndUpdate({ _id: key }, { $inc: { seq: count } }, { upsert: true, new: true, ...(session ? { session } : {}) }).lean();
    const endSeq = doc?.seq ?? count;
    return endSeq - count + 1;
}
//# sourceMappingURL=counter.model.js.map