import React,{useEffect,useRef} from 'react';
import {Assessments} from './Assessments';
export function AssessmentDialog({record,cycles,cycleId,onClose,onChanged}){
 const ref=useRef(null);useEffect(()=>{ref.current.showModal();const el=ref.current;return()=>el.close();},[]);
 return <dialog ref={ref} className="assessment-dialog" onCancel={onClose}><button type="button" className="assessment-dialog-close" onClick={onClose}>Close</button><Assessments formOnly cycles={cycles} cycleId={cycleId} initialRecord={record} onChanged={async()=>{await onChanged();onClose();}}/></dialog>;
}
