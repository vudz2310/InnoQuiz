import {createPortal} from 'react-dom';
import {buildRoomQr} from './roomQr';
import {useEffect,useMemo,useRef,useState} from 'react';
import {Copy,Download,QrCode,X,Check} from 'lucide-react';
import type {LearningActivity} from '../../services/api/Activity.api';
import {roomJoinPath} from './roomSharing';

export default function RoomShare({room,onClose}:{room:LearningActivity;onClose:()=>void}) {
 const path=roomJoinPath(room.code,room.mode),url=new URL(path,window.location.origin).href;
 const qr=useMemo(()=>buildRoomQr(url),[url]);
 const panel=useRef<HTMLElement>(null);
 const [error,setError]=useState(''),[copied,setCopied]=useState('');
 useEffect(()=>{
  const previous=document.activeElement as HTMLElement|null;
  panel.current?.focus();
  const keydown=(event:KeyboardEvent)=>{
   if(event.key==='Escape'){event.preventDefault();event.stopPropagation();onClose();}
   if(event.key==='Tab') {
    const controls=panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input');
    if(!controls?.length)return;
    const first=controls[0],last=controls[controls.length-1];
    if(event.shiftKey&&(document.activeElement===first||document.activeElement===panel.current)){event.preventDefault();last.focus();}
    else if(!event.shiftKey&&(document.activeElement===last||document.activeElement===panel.current)){event.preventDefault();first.focus();}
   }
  };
  document.addEventListener('keydown',keydown);
  return()=>{document.removeEventListener('keydown',keydown);if(previous?.isConnected)previous.focus();};
 },[onClose]);
 async function copy(value:string,label:string){try{await navigator.clipboard.writeText(value);setCopied(label);setError('');}catch{setError('Không sao chép được. Bạn có thể chọn và sao chép nội dung bên dưới.');}}
 return createPortal(<div className="fixed inset-0 z-[10000] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4" onClick={event=>{if(event.target===event.currentTarget)onClose();}}><section ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="room-share-title" className="supplemental-page ui-panel max-h-[calc(100dvh-32px)] w-full !max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 sm:p-7"><header className="flex items-start justify-between gap-3"><div><h2 id="room-share-title" className="flex items-center gap-2 text-lg font-bold"><QrCode className="h-5 w-5 text-indigo-600"/>Mời sinh viên tham gia</h2><p className="ui-muted mt-1">{room.title}</p></div><button type="button" aria-label="Đóng mã tham gia" onClick={onClose}><X className="h-4 w-4"/></button></header>
  <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start"><div className="shrink-0 rounded-xl bg-white p-2"><svg role="img" aria-label={`QR tham gia ${room.title}`} width="220" height="220" viewBox={`0 0 ${qr.size} ${qr.size}`} shapeRendering="crispEdges"><rect width={qr.size} height={qr.size} fill="white"/><path d={qr.path} fill="#0f172a"/></svg></div><div className="min-w-0 flex-1 space-y-4"><p className="ui-muted">Sinh viên quét QR hoặc mở trang Phòng thi và nhập mã:</p><div className="flex flex-wrap items-center gap-3"><strong className="select-all break-all text-3xl font-bold tracking-widest text-indigo-600 dark:text-indigo-300">{room.code}</strong><button type="button" onClick={()=>copy(room.code,'mã')}><Copy className="h-4 w-4"/>Sao chép mã</button></div><p className="text-sm">{room.classId||room.academicClassId?'Chỉ sinh viên thuộc lớp đã gán được tham gia.':'Không gán lớp. Sinh viên đã đăng nhập có mã đều có thể tham gia.'}</p><label className="block">Liên kết tham gia<input readOnly value={url} onFocus={e=>e.target.select()} className="w-full"/></label><div className="flex flex-wrap gap-2"><button type="button" onClick={()=>copy(url,'liên kết')}><Copy className="h-4 w-4"/>Sao chép liên kết</button><a className="ui-button" href={qr.download} download={`phong-thi-${room.code}.svg`}><Download className="h-4 w-4"/>Tải QR</a></div>{copied&&<p role="status" className="flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-300"><Check className="h-4 w-4"/>Đã sao chép {copied}.</p>}{error&&<p role="alert">{error}</p>}{['localhost','127.0.0.1'].includes(window.location.hostname)&&<p className="text-xs text-slate-500">Đang chạy trên máy cá nhân: QR chứa địa chỉ máy này. Khi dùng điện thoại, mở website bằng địa chỉ mạng nội bộ hoặc tên miền đã triển khai.</p>}</div></div>
 </section></div>,document.body);
}
