import { learningClient } from './learning-client';
import { parseLearningProfile, parseParticipation, type LearningProfile, type Participation, ACTIVITIES } from '../model/learning';
import { newRecordId } from '../../../../utils/identifiers';
export type GuidedAssignment={id:string;owner_id:string;therapist_id:string;activity_id:string;notes:string;created_at:string;completed_at:string|null};
export type LearningFeedback={id:string;participation_id:string;owner_id:string;therapist_id:string;message:string;created_at:string};
export type GuidedCare={profile:LearningProfile|null;sharing:boolean;assignments:GuidedAssignment[];feedback:LearningFeedback[];participation:Participation[]};
export async function loadExistingAssignments():Promise<{id:string;task_type:string;content_reference:string|null;notes:string|null}[]> {
 const {account,client,authorization}=await learningClient();
 const {data,error}=await client.from('assigned_tasks').select('id,task_type,content_reference,notes').eq('patient_id',account.owner).eq('is_completed',false).order('created_at',{ascending:false}).limit(100).setHeader('Authorization',authorization);
 account.assertCurrent();if(error)throw new Error('Existing assignments could not be loaded.');
 return data??[];
}
export async function loadGuidedCare(ownerId?:string):Promise<GuidedCare> {
 const {account,client,authorization}=await learningClient(),owner=ownerId??account.owner;
 const responses=await Promise.all([
  client.from('learning_profiles').select('*').eq('owner_id',owner).setHeader('Authorization',authorization).maybeSingle(),
  client.from('learning_sharing').select('owner_id,therapist_id').eq('owner_id',owner).setHeader('Authorization',authorization),
  client.from('guided_assignments').select('*').eq('owner_id',owner).order('completed_at',{ascending:true,nullsFirst:true}).order('created_at',{ascending:false}).limit(100).setHeader('Authorization',authorization),
  client.from('learning_feedback').select('*').eq('owner_id',owner).order('created_at',{ascending:false}).limit(100).setHeader('Authorization',authorization),
  client.from('learning_participation').select('owner_id,payload').eq('owner_id',owner).eq('deleted',false).order('updated_at',{ascending:false}).limit(100).setHeader('Authorization',authorization),
 ]);account.assertCurrent();
 if(responses.some(r=>r.error))throw new Error('Care updates could not be loaded. Check your connection and access.');
 if(ownerId&&!responses[0].data)throw new Error('The learner has not shared guided practice with you.');
 const participation=(responses[4].data??[]).map(r=>{if(r.owner_id!==owner)throw new Error('Invalid history owner.');return parseParticipation(r.payload);});
 return {profile:responses[0].data?parseLearningProfile(responses[0].data.profile):null,sharing:!!responses[1].data?.length,
  assignments:(responses[2].data??[]) as GuidedAssignment[],feedback:(responses[3].data??[]) as LearningFeedback[],participation};
}
export async function setGuidedSharing(enabled:boolean) {
 const {account,client,authorization}=await learningClient();
 const {error}=await client.rpc('set_learning_sharing',{p_enabled:enabled,p_notice_version:enabled?'guided-sharing-v1':null}).setHeader('Authorization',authorization);
 account.assertCurrent();if(error)throw new Error('Sharing could not be changed. Check your connection and assigned therapist.');
}
export async function completeGuidedAssignment(id:string) {
 const {account,client,authorization}=await learningClient();
 const {error}=await client.rpc('complete_guided_assignment',{p_id:id}).setHeader('Authorization',authorization);
 account.assertCurrent();if(error)throw new Error('Assignment could not be marked complete. Please retry.');
}
export async function assignGuidedActivity(owner:string,activityId:string,notes:string,id:string) {
 if(!ACTIVITIES.some(a=>a.id===activityId)||notes.trim().length>2000)throw new Error('Choose an activity and use at most 2,000 characters.');
 const {account,client,authorization}=await learningClient();
 const {error}=await client.rpc('assign_guided_activity',{p_id:id,p_owner:owner,p_activity:activityId,p_notes:notes.trim()}).setHeader('Authorization',authorization);
 account.assertCurrent();if(error)throw new Error('Assignment could not be saved. Confirm that this learner still shares guided practice.');
}
export async function addGuidedFeedback(participationId:string,message:string,id:string=newRecordId()) {
 if(!message.trim()||message.trim().length>2000)throw new Error('Use 1–2,000 characters for feedback.');
 const {account,client,authorization}=await learningClient();
 const {error}=await client.rpc('add_learning_feedback',{p_id:id,p_participation:participationId,p_message:message.trim()}).setHeader('Authorization',authorization);
 account.assertCurrent();if(error)throw new Error('Feedback could not be saved. Confirm sharing and retry.');
}
export async function loadGuidedAssignment(id:string) {
 const {account,client,authorization}=await learningClient();
 const {data,error}=await client.from('guided_assignments').select('*').eq('id',id).eq('owner_id',account.owner).setHeader('Authorization',authorization).single();
 account.assertCurrent();if(error||!data)throw new Error('This assignment could not be opened. Check your connection.');
 return data as GuidedAssignment;
}
