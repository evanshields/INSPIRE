import { db } from "@/lib/db";
import { activityLogs } from "@/lib/db/schema";

interface LogActivityParams {
  applicationId: string;
  activityType: string;
  description: string;
  previousValue?: any;
  newValue?: any;
  performedBy?: string;
  performedByName?: string;
}

export async function logActivity(params: LogActivityParams) {
  await db.insert(activityLogs).values({
    applicationId: params.applicationId,
    activityType: params.activityType,
    description: params.description,
    previousValue: params.previousValue ?? null,
    newValue: params.newValue ?? null,
    performedBy: params.performedBy ?? null,
    performedByName: params.performedByName ?? null,
  });
}

/**
 * Compare two objects and return which fields changed.
 * Works for flat fields and shallow JSONB comparison.
 */
export function diffFields(
  oldObj: Record<string, any>,
  newObj: Record<string, any>,
  fieldNames: string[]
): {
  changed: boolean;
  changedFields: string[];
  previousValue: Record<string, any>;
  newValue: Record<string, any>;
} {
  const changedFields: string[] = [];
  const previousValue: Record<string, any> = {};
  const newValue: Record<string, any> = {};

  for (const field of fieldNames) {
    if (newObj[field] === undefined) continue;

    const oldVal = oldObj[field];
    const newVal = newObj[field];

    const oldStr = JSON.stringify(oldVal ?? null);
    const newStr = JSON.stringify(newVal ?? null);

    if (oldStr !== newStr) {
      changedFields.push(field);
      previousValue[field] = oldVal ?? null;
      newValue[field] = newVal ?? null;
    }
  }

  return {
    changed: changedFields.length > 0,
    changedFields,
    previousValue,
    newValue,
  };
}

/**
 * Build a human-readable description of changed fields.
 */
export function describeChanges(changedFields: string[]): string {
  if (changedFields.length === 0) return "No changes";
  if (changedFields.length === 1) return `Updated ${formatFieldName(changedFields[0])}`;
  if (changedFields.length <= 3) return `Updated ${changedFields.map(formatFieldName).join(", ")}`;
  return `Updated ${changedFields.length} fields`;
}

function formatFieldName(field: string): string {
  return field
    .replace(/([A-Z])/g, " $1")
    .replace(/_/g, " ")
    .trim()
    .toLowerCase();
}
