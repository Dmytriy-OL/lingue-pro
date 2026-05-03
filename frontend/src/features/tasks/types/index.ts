export interface TaskJob {
  task_id: string;
  status: "queued" | "in_progress" | "complete" | "failed" | string;
  result?: unknown;
}
