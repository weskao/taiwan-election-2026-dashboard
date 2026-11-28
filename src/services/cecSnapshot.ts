import type {Mayor} from '../domain/model'
import type {CouncilResult} from './cecMayor'
import config from '../../config/sources.json'
import {validateSnapshot} from '../domain/snapshotValidation'
export type Observation<T>={collectedAt:string;result:T}
export type CecSnapshot={
 schemaVersion:1;collectedAt:string|null;
 mayors:Record<string,Observation<Mayor>>;
 council:Record<string,Observation<CouncilResult>>;
 failedKeys:string[];
 history:{t:number;v:number[]}[];
}
export async function loadCecSnapshot():Promise<CecSnapshot>{
 const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname)||import.meta.env.DEV
 const url=local?import.meta.env.BASE_URL+config.publication.localPath:config.publication.snapshotUrl
 const response=await fetch(url,{signal:AbortSignal.timeout(22000),cache:'no-cache'})
 if(!response.ok)throw new Error('error.http',{cause:{status:response.status}})
 return validateSnapshot(await response.json())
}
