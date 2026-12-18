import {describe,it,expect} from 'vitest';import {localToUtc,toLocalInput} from './timezone';
describe('timezone input',()=>{
 it('round trips Bangkok local time to UTC',()=>{expect(localToUtc('2026-09-18T13:54','Asia/Bangkok')).toBe('2026-09-18T06:54:00.000Z');expect(toLocalInput('2026-09-18T06:54:00Z','Asia/Bangkok')).toBe('2026-09-18T13:54');});
 it('handles a New York daylight saving offset',()=>{expect(localToUtc('2026-07-01T09:30','America/New_York')).toBe('2026-07-01T13:30:00.000Z');});
});
