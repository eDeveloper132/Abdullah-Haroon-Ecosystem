import mongoose, { type ClientSession, type Model } from "mongoose";
export interface ICounter {
    _id: string;
    seq: number;
}
export declare const Counter: Model<ICounter>;
/**
 * Atomically claim the one-time bootstrap administrator creation lock.
 * Returns true ONLY for the first caller that creates the lock document.
 */
export declare function claimBootstrapAdminLock(): Promise<boolean>;
/**
 * Release the bootstrap admin lock if initial admin user creation failed before any user existed.
 */
export declare function releaseBootstrapAdminLock(): Promise<void>;
/**
 * Acquire a serialized transaction write-lock on the admin-access invariant document.
 * Prevents snapshot-isolation write-skew when two administrators attempt concurrent demotions.
 */
export declare function acquireAdminAccessGuardLock(session?: ClientSession): Promise<void>;
/**
 * Extract the trailing numeric sequence from formatted IDs like:
 * VCH-202612-001, REC-202612-1042, SAL-202612-015, EXP-202612-003, TCH-024.
 */
export declare function extractNumericSuffix(formattedId: unknown): number;
/**
 * Find the true numeric maximum suffix across existing documents for a prefix
 * without falling victim to lexicographic string sort ("999" > "1000").
 */
export declare function findTrueMaxSuffix(model: mongoose.Model<any>, fieldName: string, prefixRegex: RegExp, session?: ClientSession): Promise<number>;
/**
 * Atomically allocate the next single sequential number for `key`.
 */
export declare function getNextSequence(key: string, existingMaxFloor?: number, session?: ClientSession): Promise<number>;
/**
 * Atomically reserve a contiguous block of `count` sequential numbers for batch operations.
 * Returns the starting sequence number (inclusive).
 */
export declare function reserveSequenceBlock(key: string, count: number, existingMaxFloor?: number, session?: ClientSession): Promise<number>;
//# sourceMappingURL=counter.model.d.ts.map