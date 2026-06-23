import { create } from 'zustand';
import type { GenerationJob } from '../models/types';

export interface GenerationQueueState {
  jobs: GenerationJob[];
  processingCount: number;
  maxConcurrent: 3;

  enqueue: (job: GenerationJob) => void;
  processNext: () => void;
  completeJob: (jobId: string, resultId: string) => void;
  failJob: (jobId: string, error: string) => void;
  checkTimeout: () => void;
  getQueuePosition: (jobId: string) => number;
}

export const useGenerationQueueStore = create<GenerationQueueState>((set, get) => ({
  jobs: [],
  processingCount: 0,
  maxConcurrent: 3,

  enqueue: (job: GenerationJob) => {
    set((state) => ({
      jobs: [...state.jobs, job],
    }));
    get().processNext();
  },

  processNext: () => {
    const state = get();
    if (state.processingCount >= state.maxConcurrent) {
      return;
    }

    const pendingJob = state.jobs.find((job) => job.status === 'pending');
    if (!pendingJob) {
      return;
    }

    set((state) => ({
      jobs: state.jobs.map((job) =>
        job.id === pendingJob.id
          ? { ...job, status: 'processing' as const, startedAt: new Date().toISOString() }
          : job
      ),
      processingCount: state.processingCount + 1,
    }));
  },

  completeJob: (jobId: string, resultId: string) => {
    set((state) => ({
      jobs: state.jobs.map((job) =>
        job.id === jobId
          ? {
              ...job,
              status: 'completed' as const,
              completedAt: new Date().toISOString(),
              resultId,
            }
          : job
      ),
      processingCount: Math.max(0, state.processingCount - 1),
    }));
    get().processNext();
  },

  failJob: (jobId: string, error: string) => {
    set((state) => ({
      jobs: state.jobs.map((job) =>
        job.id === jobId
          ? {
              ...job,
              status: 'failed' as const,
              completedAt: new Date().toISOString(),
              error,
            }
          : job
      ),
      processingCount: Math.max(0, state.processingCount - 1),
    }));
    get().processNext();
  },

  checkTimeout: () => {
    const state = get();
    const now = Date.now();

    const timedOutJobs = state.jobs.filter(
      (job) =>
        job.status === 'processing' &&
        job.startedAt !== null &&
        now - new Date(job.startedAt).getTime() > 120000
    );

    for (const job of timedOutJobs) {
      get().failJob(job.id, 'Timeout de processamento: job excedeu 120 segundos');
    }
  },

  getQueuePosition: (jobId: string) => {
    const state = get();
    const targetJob = state.jobs.find((job) => job.id === jobId);

    if (!targetJob || targetJob.status !== 'pending') {
      return 0;
    }

    const pendingJobsBefore = state.jobs.filter(
      (job) =>
        job.status === 'pending' &&
        job.id !== jobId &&
        state.jobs.indexOf(job) < state.jobs.indexOf(targetJob)
    );

    return pendingJobsBefore.length + 1;
  },
}));
