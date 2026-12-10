import {
  COMPLAINT_CATEGORY_LABEL,
  COMPLAINT_PRIORITY_LABEL,
  COMPLAINT_STATUS_LABEL,
} from "../types/dto_complaint";

export function complaintStatusLabel(status: string) {
  return COMPLAINT_STATUS_LABEL[status] ?? status;
}

export function complaintCategoryLabel(category: string) {
  return COMPLAINT_CATEGORY_LABEL[category] ?? category;
}

export function complaintPriorityLabel(priority: string) {
  return COMPLAINT_PRIORITY_LABEL[priority] ?? priority;
}
