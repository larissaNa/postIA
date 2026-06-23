import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useGenerationQueueStore } from '../../src/stores/generation-queue.store';
import type { GenerationJob } from '../../src/models/types';

function createMockJob(overrides: Partial<GenerationJob> = {}): GenerationJob {
  return {
    id: crypto.randomUUID(),
    userId: 'user-1',
    jobType: 'carousel',
    status: 'pending',
    payload: {},
    resultId: null,
    startedAt: null,
    completedAt: null,
    error: null,
    ...overrides,
  };
}

describe('Generation Queue Store', () => {
  beforeEach(() => {
    useGenerationQueueStore.setState({
      jobs: [],
      processingCount: 0,
    });
  });

  describe('enqueue', () => {
    it('should add a job to the jobs array', () => {
      const job = createMockJob();
      useGenerationQueueStore.getState().enqueue(job);

      const state = useGenerationQueueStore.getState();
      expect(state.jobs).toHaveLength(1);
      expect(state.jobs[0].id).toBe(job.id);
    });

    it('should call processNext after enqueue', () => {
      const job = createMockJob();
      useGenerationQueueStore.getState().enqueue(job);

      const state = useGenerationQueueStore.getState();
      // The job should have been picked up for processing
      expect(state.jobs[0].status).toBe('processing');
      expect(state.processingCount).toBe(1);
    });
  });

  describe('processNext (FIFO)', () => {
    it('should process the oldest pending job first', () => {
      const job1 = createMockJob({ id: 'job-1' });
      const job2 = createMockJob({ id: 'job-2' });
      const job3 = createMockJob({ id: 'job-3' });

      useGenerationQueueStore.getState().enqueue(job1);
      useGenerationQueueStore.getState().enqueue(job2);
      useGenerationQueueStore.getState().enqueue(job3);

      const state = useGenerationQueueStore.getState();
      expect(state.jobs[0].status).toBe('processing');
      expect(state.jobs[1].status).toBe('processing');
      expect(state.jobs[2].status).toBe('processing');
      expect(state.processingCount).toBe(3);
    });

    it('should not process more than maxConcurrent (3) jobs', () => {
      const jobs = Array.from({ length: 5 }, (_, i) =>
        createMockJob({ id: `job-${i}` })
      );

      for (const job of jobs) {
        useGenerationQueueStore.getState().enqueue(job);
      }

      const state = useGenerationQueueStore.getState();
      const processingJobs = state.jobs.filter((j) => j.status === 'processing');
      const pendingJobs = state.jobs.filter((j) => j.status === 'pending');

      expect(processingJobs).toHaveLength(3);
      expect(pendingJobs).toHaveLength(2);
      expect(state.processingCount).toBe(3);
    });

    it('should set startedAt when processing starts', () => {
      const job = createMockJob();
      useGenerationQueueStore.getState().enqueue(job);

      const state = useGenerationQueueStore.getState();
      expect(state.jobs[0].startedAt).not.toBeNull();
    });

    it('should do nothing if no pending jobs exist', () => {
      useGenerationQueueStore.setState({
        jobs: [createMockJob({ status: 'completed', id: 'done-1' })],
        processingCount: 0,
      });

      useGenerationQueueStore.getState().processNext();
      const state = useGenerationQueueStore.getState();
      expect(state.processingCount).toBe(0);
    });
  });

  describe('completeJob', () => {
    it('should update job status to completed and set resultId', () => {
      const job = createMockJob({ id: 'job-1' });
      useGenerationQueueStore.getState().enqueue(job);
      useGenerationQueueStore.getState().completeJob('job-1', 'result-123');

      const state = useGenerationQueueStore.getState();
      const completedJob = state.jobs.find((j) => j.id === 'job-1');
      expect(completedJob?.status).toBe('completed');
      expect(completedJob?.resultId).toBe('result-123');
      expect(completedJob?.completedAt).not.toBeNull();
    });

    it('should decrement processingCount', () => {
      const job = createMockJob({ id: 'job-1' });
      useGenerationQueueStore.getState().enqueue(job);
      expect(useGenerationQueueStore.getState().processingCount).toBe(1);

      useGenerationQueueStore.getState().completeJob('job-1', 'result-1');
      expect(useGenerationQueueStore.getState().processingCount).toBe(0);
    });

    it('should process next pending job after completion', () => {
      const jobs = Array.from({ length: 4 }, (_, i) =>
        createMockJob({ id: `job-${i}` })
      );

      for (const job of jobs) {
        useGenerationQueueStore.getState().enqueue(job);
      }

      // 3 processing, 1 pending
      expect(useGenerationQueueStore.getState().processingCount).toBe(3);
      const pendingBefore = useGenerationQueueStore.getState().jobs.filter(
        (j) => j.status === 'pending'
      );
      expect(pendingBefore).toHaveLength(1);

      // Complete one job
      useGenerationQueueStore.getState().completeJob('job-0', 'result-0');

      const state = useGenerationQueueStore.getState();
      // The pending job should now be processing
      expect(state.processingCount).toBe(3);
      const pendingAfter = state.jobs.filter((j) => j.status === 'pending');
      expect(pendingAfter).toHaveLength(0);
    });
  });

  describe('failJob', () => {
    it('should update job status to failed and store error', () => {
      const job = createMockJob({ id: 'job-1' });
      useGenerationQueueStore.getState().enqueue(job);
      useGenerationQueueStore.getState().failJob('job-1', 'Something went wrong');

      const state = useGenerationQueueStore.getState();
      const failedJob = state.jobs.find((j) => j.id === 'job-1');
      expect(failedJob?.status).toBe('failed');
      expect(failedJob?.error).toBe('Something went wrong');
      expect(failedJob?.completedAt).not.toBeNull();
    });

    it('should decrement processingCount', () => {
      const job = createMockJob({ id: 'job-1' });
      useGenerationQueueStore.getState().enqueue(job);
      expect(useGenerationQueueStore.getState().processingCount).toBe(1);

      useGenerationQueueStore.getState().failJob('job-1', 'error');
      expect(useGenerationQueueStore.getState().processingCount).toBe(0);
    });

    it('should process next pending job after failure', () => {
      const jobs = Array.from({ length: 4 }, (_, i) =>
        createMockJob({ id: `job-${i}` })
      );

      for (const job of jobs) {
        useGenerationQueueStore.getState().enqueue(job);
      }

      useGenerationQueueStore.getState().failJob('job-0', 'timeout');

      const state = useGenerationQueueStore.getState();
      expect(state.processingCount).toBe(3);
      const pendingAfter = state.jobs.filter((j) => j.status === 'pending');
      expect(pendingAfter).toHaveLength(0);
    });
  });

  describe('checkTimeout', () => {
    it('should fail jobs that exceed 120 seconds', () => {
      const pastTime = new Date(Date.now() - 130000).toISOString(); // 130s ago
      useGenerationQueueStore.setState({
        jobs: [
          createMockJob({
            id: 'job-old',
            status: 'processing',
            startedAt: pastTime,
          }),
        ],
        processingCount: 1,
      });

      useGenerationQueueStore.getState().checkTimeout();

      const state = useGenerationQueueStore.getState();
      const job = state.jobs.find((j) => j.id === 'job-old');
      expect(job?.status).toBe('failed');
      expect(job?.error).toContain('Timeout');
      expect(job?.completedAt).not.toBeNull();
    });

    it('should not fail jobs within the 120 second timeout', () => {
      const recentTime = new Date(Date.now() - 60000).toISOString(); // 60s ago
      useGenerationQueueStore.setState({
        jobs: [
          createMockJob({
            id: 'job-recent',
            status: 'processing',
            startedAt: recentTime,
          }),
        ],
        processingCount: 1,
      });

      useGenerationQueueStore.getState().checkTimeout();

      const state = useGenerationQueueStore.getState();
      const job = state.jobs.find((j) => j.id === 'job-recent');
      expect(job?.status).toBe('processing');
    });

    it('should not affect pending or completed jobs', () => {
      useGenerationQueueStore.setState({
        jobs: [
          createMockJob({ id: 'pending-job', status: 'pending' }),
          createMockJob({
            id: 'completed-job',
            status: 'completed',
            completedAt: new Date().toISOString(),
          }),
        ],
        processingCount: 0,
      });

      useGenerationQueueStore.getState().checkTimeout();

      const state = useGenerationQueueStore.getState();
      expect(state.jobs[0].status).toBe('pending');
      expect(state.jobs[1].status).toBe('completed');
    });
  });

  describe('getQueuePosition', () => {
    it('should return position 1 for the first pending job', () => {
      // Set up: 3 processing + 1 pending
      useGenerationQueueStore.setState({
        jobs: [
          createMockJob({ id: 'proc-1', status: 'processing', startedAt: new Date().toISOString() }),
          createMockJob({ id: 'proc-2', status: 'processing', startedAt: new Date().toISOString() }),
          createMockJob({ id: 'proc-3', status: 'processing', startedAt: new Date().toISOString() }),
          createMockJob({ id: 'pending-1', status: 'pending' }),
        ],
        processingCount: 3,
      });

      const position = useGenerationQueueStore.getState().getQueuePosition('pending-1');
      expect(position).toBe(1);
    });

    it('should return correct position for multiple pending jobs', () => {
      useGenerationQueueStore.setState({
        jobs: [
          createMockJob({ id: 'proc-1', status: 'processing', startedAt: new Date().toISOString() }),
          createMockJob({ id: 'proc-2', status: 'processing', startedAt: new Date().toISOString() }),
          createMockJob({ id: 'proc-3', status: 'processing', startedAt: new Date().toISOString() }),
          createMockJob({ id: 'pending-1', status: 'pending' }),
          createMockJob({ id: 'pending-2', status: 'pending' }),
          createMockJob({ id: 'pending-3', status: 'pending' }),
        ],
        processingCount: 3,
      });

      expect(useGenerationQueueStore.getState().getQueuePosition('pending-1')).toBe(1);
      expect(useGenerationQueueStore.getState().getQueuePosition('pending-2')).toBe(2);
      expect(useGenerationQueueStore.getState().getQueuePosition('pending-3')).toBe(3);
    });

    it('should return 0 for non-pending jobs', () => {
      const job = createMockJob({ id: 'job-1' });
      useGenerationQueueStore.getState().enqueue(job);

      // job-1 is now processing
      const position = useGenerationQueueStore.getState().getQueuePosition('job-1');
      expect(position).toBe(0);
    });

    it('should return 0 for non-existent job IDs', () => {
      const position = useGenerationQueueStore.getState().getQueuePosition('non-existent');
      expect(position).toBe(0);
    });
  });

  describe('maxConcurrent', () => {
    it('should always be 3', () => {
      expect(useGenerationQueueStore.getState().maxConcurrent).toBe(3);
    });
  });
});
