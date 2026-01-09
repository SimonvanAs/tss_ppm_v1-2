import { describe, it, expect } from 'vitest';
import { getScoreClass } from './scoreHelpers';

describe('getScoreClass', () => {
  describe('returns correct class for score ranges', () => {
    it('should return "high" for scores >= 2.5', () => {
      expect(getScoreClass(2.5)).toBe('high');
      expect(getScoreClass(2.75)).toBe('high');
      expect(getScoreClass(3.0)).toBe('high');
    });

    it('should return "medium" for scores >= 1.5 and < 2.5', () => {
      expect(getScoreClass(1.5)).toBe('medium');
      expect(getScoreClass(2.0)).toBe('medium');
      expect(getScoreClass(2.49)).toBe('medium');
    });

    it('should return "low" for scores < 1.5', () => {
      expect(getScoreClass(1.0)).toBe('low');
      expect(getScoreClass(1.49)).toBe('low');
      expect(getScoreClass(0.5)).toBe('low');
    });
  });

  describe('handles edge cases', () => {
    it('should return empty string for null', () => {
      expect(getScoreClass(null)).toBe('');
    });

    it('should return empty string for undefined', () => {
      expect(getScoreClass(undefined)).toBe('');
    });

    it('should return empty string for 0', () => {
      expect(getScoreClass(0)).toBe('');
    });
  });

  describe('threshold boundaries', () => {
    // These tests document the exact boundary behavior
    it('should treat 1.5 as medium (not low)', () => {
      expect(getScoreClass(1.5)).toBe('medium');
    });

    it('should treat 2.5 as high (not medium)', () => {
      expect(getScoreClass(2.5)).toBe('high');
    });
  });
});
