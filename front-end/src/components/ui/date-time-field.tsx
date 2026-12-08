import {useId} from 'react';
import {CalendarDays,Clock3,X} from 'lucide-react';
import {SearchableSelect} from './searchable-select';
import {updateLocalDateTime} from '../../features/activities/roomSharing';

export function DateTimeField({label,value,onChange,min,description}:{label:string;value:string;onChange:(value:string)=>void;min?:string;description?:string}) {
 const id=useId();
 const [date='',time='00:00']=value.split('T');
 const [hour='00',minute='00']=time.split(':');
 return <fieldset className="date-time-field min-w-0"><legend className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-300">{label}</legend>
  <div className="flex min-w-0 flex-wrap items-center gap-2">
   <div className="relative min-w-40 flex-[2]"><CalendarDays aria-hidden="true" className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400"/><input id={id} aria-label={`${label}: ngày`} type="date" min={min?.slice(0,10)} value={date} onChange={e=>onChange(updateLocalDateTime(value,{date:e.target.value}))} className="w-full pl-9"/></div>
   <Clock3 aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-400"/>
   <div className="min-w-16 flex-1"><SearchableSelect label="Giờ" containerClassName="time-select" value={hour} onChange={v=>onChange(updateLocalDateTime(value,{time:`${v}:${minute}`}))} options={Array.from({length:24},(_,h)=>({value:String(h).padStart(2,'0'),label:String(h).padStart(2,'0')}))} disabled={!date} allowClear={false}/></div>
   <span aria-hidden="true" className="text-slate-400">:</span><div className="min-w-16 flex-1"><SearchableSelect label="Phút" containerClassName="time-select" value={minute} onChange={v=>onChange(updateLocalDateTime(value,{time:`${hour}:${v}`}))} options={Array.from({length:60},(_,m)=>({value:String(m).padStart(2,'0'),label:String(m).padStart(2,'0')}))} disabled={!date} allowClear={false}/></div>
   {value&&<button type="button" aria-label={`Xóa ${label.toLowerCase()}`} onClick={()=>onChange('')} className="shrink-0 !px-2"><X className="h-4 w-4"/></button>}
  </div><p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{description??'Giờ địa phương · định dạng 24 giờ.'}</p>
 </fieldset>;
}
