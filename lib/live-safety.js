/**
 * Domain-level guardrails shared by the authenticated staff workflow.
 * These helpers never contact Piezas, mutate attendance, or authorize a pickup.
 */
const dataOf = record => record?.data ?? {};

export const canReportAttendance = record => {
  const data = dataOf(record);
  return data.status === 'checked_in' && !data.release;
};

export function guardianHealth(child) {
  return [
    child?.medical && `Medical conditions: ${child.medical}`,
    child?.medications && `Medications and location: ${child.medications}`,
    child?.allergies && `Allergies: ${child.allergies}`,
  ].filter(Boolean).join('\n');
}

/** An instructor needs the assigned child's name and current care note, not the full profile. */
export function instructorChildView(record, assignment) {
  const child = dataOf(record);
  const assigned = dataOf(assignment).childRecordId === record?.id;
  return {
    id: record.id,
    displayName: child.displayName,
    medical: assigned && canReportAttendance(assignment) ? guardianHealth(child) : '',
  };
}

export function instructorReportView(record) {
  const data = dataOf(record);
  const fields = ['childRecordId','groupRecordId','childName','bib','lastSeenTime','lastSeenPlace','reportedAt','reporterName','foundAt','foundByName','foundByRole'];
  return {id:record.id,...Object.fromEntries(fields.filter(key => Object.hasOwn(data,key)).map(key => [key,data[key]])),status:record.status};
}

export class InvalidObservationError extends Error {
  constructor(message='Enter a child, valid last-seen time and place, and short observations.') {
    super(message);
    this.name='InvalidObservationError';
  }
}

export function parseIncidentObservation(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new InvalidObservationError();
  const clean = (field,max,required=false) => {
    const value=body[field];
    if(value === undefined && !required) return '';
    if(typeof value !== 'string') throw new InvalidObservationError();
    const result=value.trim();
    if((required && !result) || result.length>max) throw new InvalidObservationError();
    return result;
  };
  const childRecordId=clean('childRecordId',128,true);
  const rawTime=clean('lastSeenTime',5,true);
  const time=/^(\d{2}):(\d{2})$/.exec(rawTime);
  if(!time || Number(time[1])>23 || Number(time[2])>59) throw new InvalidObservationError();
  const hour=Number(time[1]);
  return {
    childRecordId,
    lastSeenTime:`${hour%12||12}:${time[2]} ${hour<12?'AM':'PM'}`,
    lastSeenPlace:clean('lastSeenPlace',500,true),
    clothing:clean('clothing',500),
    equipment:clean('equipment',500),
    injuries:clean('injuries',500),
  };
}

export const liveReleaseAvailability = () => ({
  enabled:false,
  reason:'Live release requires an atomic attendance and incident transition. Use your established manual pickup procedure.',
});
