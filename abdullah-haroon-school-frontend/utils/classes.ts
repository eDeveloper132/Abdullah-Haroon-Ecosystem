/**
 * Standard class list for Lady Nusrat Haroon School.
 * Shared across student admission, student records, student editing,
 * student attendance, fee structures, and monthly fee vouchers.
 */
export const SCHOOL_CLASSES = [
  "Montessori",
  "Nursery",
  "KG-1",
  "KG-2",
  "Class 1",
  "Class 2",
  "Class 3",
  "Class 4",
  "Class 5",
  "Class 6",
  "Class 7",
  "Class 8",
  "Class 9",
  "Class 10",
] as const;

export type SchoolClassName = (typeof SCHOOL_CLASSES)[number];
