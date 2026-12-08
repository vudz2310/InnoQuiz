import {useCallback,useEffect,useId,useMemo,useRef,useState,type ReactNode,type KeyboardEvent} from 'react';
import {createPortal} from 'react-dom';
import {ChevronDown,Search,X,Check,AlertCircle} from 'lucide-react';
import {selectPopoverPosition,nextEnabledIndex} from './select-geometry';

function normalize(text:string) {return text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase().trim();}
export interface SearchableOption {
  value: string;
  label: string;
  subLabel?: string;
  badge?: string;
  count?: number;
  disabled?: boolean;
}

export interface SearchableSelectProps {
  label?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  options: SearchableOption[];
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: string | boolean;
  disabled?: boolean;
  required?: boolean;
  icon?: ReactNode;
  emptyMessage?: string;
  size?: "sm" | "md" | "lg";
  allowClear?: boolean;
  className?: string;
  containerClassName?: string;
}


export function SearchableSelect({label,placeholder='Chọn một mục...',searchPlaceholder='Nhập để tìm kiếm...',options,value,onChange,onBlur,error,disabled=false,required=false,icon,emptyMessage='Không tìm thấy kết quả phù hợp.',size='md',allowClear=true,className='',containerClassName=''}:SearchableSelectProps) {
  const id=useId(),triggerId=`${id}-trigger`,labelId=`${id}-label`,listId=`${id}-list`,errorId=`${id}-error`;
  const [open,setOpen]=useState(false),[search,setSearch]=useState(''),[highlight,setHighlight]=useState(-1);
  const [position,setPosition]=useState<ReturnType<typeof selectPopoverPosition>|null>(null);
  const triggerRef=useRef<HTMLButtonElement>(null),containerRef=useRef<HTMLDivElement>(null),popupRef=useRef<HTMLDivElement>(null),inputRef=useRef<HTMLInputElement>(null);
  const selected=options.find(option=>option.value===value);
  const filtered=useMemo(()=>{const query=normalize(search);return query?options.filter(option=>normalize([option.label,option.subLabel,option.badge,option.value].filter(Boolean).join(' ')).includes(query)):options;},[options,search]);
  const active=highlight>=0&&filtered[highlight]&&!filtered[highlight].disabled?highlight:nextEnabledIndex(filtered,-1,1);
  const activeId=active>=0?`${id}-option-${active}`:undefined;
  const close=useCallback((restoreFocus=false)=>{setOpen(false);setSearch('');setHighlight(-1);onBlur?.();if(restoreFocus)triggerRef.current?.focus();},[onBlur]);
  const measure=useCallback(()=>{if(triggerRef.current)setPosition(selectPopoverPosition(triggerRef.current.getBoundingClientRect(),window.innerWidth,window.innerHeight));},[]);
  function show(direction:1|-1=1) {
    if(disabled)return;
    measure();setSearch('');const selectedIndex=options.findIndex(option=>option.value===value&&!option.disabled);
    setHighlight(selectedIndex>=0?selectedIndex:nextEnabledIndex(options,direction===1?-1:0,direction));setOpen(true);
  }
  function choose(option:SearchableOption){if(option.disabled)return;onChange(option.value);close(true);}
  useEffect(()=>{
    if(!open)return;
    inputRef.current?.focus();
    const outside=(event:PointerEvent)=>{const target=event.target as Node;if(!containerRef.current?.contains(target)&&!popupRef.current?.contains(target))close();};
    const scroll=(event:Event)=>{if(!popupRef.current?.contains(event.target as Node))measure();};
    document.addEventListener('pointerdown',outside);window.addEventListener('resize',measure);window.addEventListener('scroll',scroll,true);
    const observer=new ResizeObserver(measure);if(triggerRef.current)observer.observe(triggerRef.current);
    return ()=>{document.removeEventListener('pointerdown',outside);window.removeEventListener('resize',measure);window.removeEventListener('scroll',scroll,true);observer.disconnect();};
  },[open,close,measure]);
  useEffect(()=>{if(open&&activeId)document.getElementById(activeId)?.scrollIntoView({block:'nearest'});},[open,activeId]);
  function keyboard(event:KeyboardEvent) {
    if(event.key==='Escape'&&open){event.preventDefault();event.stopPropagation();close(true);return;}
    if(event.key==='Tab'&&open){triggerRef.current?.focus();close();return;}
    if(!open){if(['Enter',' ','ArrowDown','ArrowUp'].includes(event.key)){event.preventDefault();show(event.key==='ArrowUp'?-1:1);}return;}
    if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();setHighlight(nextEnabledIndex(filtered,active,event.key==='ArrowDown'?1:-1));}
    else if(event.key==='Home'||event.key==='End'){event.preventDefault();setHighlight(nextEnabledIndex(filtered,event.key==='Home'?-1:0,event.key==='Home'?1:-1));}
    else if(event.key==='Enter'){event.preventDefault();if(active>=0)choose(filtered[active]);}
  }
  const sizes={sm:'min-h-[36px] px-3 py-2 text-xs',md:'min-h-[44px] px-3.5 py-2.5 text-sm',lg:'min-h-[48px] px-4 py-3 text-base'};
  const errorMessage=typeof error==='string'?error:undefined;
  return <div ref={containerRef} className={`relative flex w-full flex-col gap-1.5 ${containerClassName}`}>
    {label&&<label id={labelId} htmlFor={triggerId} className="text-xs font-semibold text-slate-900 dark:text-slate-200">{label}{required&&<span className="ml-1 text-rose-500" aria-hidden="true">*</span>}</label>}
    <div className="relative">
      <button ref={triggerRef} id={triggerId} type="button" role="combobox" aria-haspopup="listbox" aria-expanded={open&&!disabled} aria-controls={open?listId:undefined} aria-labelledby={label?labelId:undefined} aria-label={label?undefined:placeholder} aria-required={required} aria-invalid={Boolean(error)} aria-describedby={errorMessage?errorId:undefined} disabled={disabled} onKeyDown={keyboard} onClick={()=>open?close():show()}
        className={`flex w-full items-center justify-between gap-3 rounded-xl border text-left font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:cursor-not-allowed disabled:opacity-60 ${sizes[size]} ${selected&&allowClear?'pr-16':''} ${error?'border-rose-500 bg-white text-rose-700 dark:bg-[#111827]':open?'border-indigo-500 bg-white ring-2 ring-indigo-500/15 dark:bg-[#111827]':'border-slate-200 bg-white text-slate-900 hover:border-slate-400 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-100'} ${className}`}>
        <span className="flex min-w-0 flex-1 items-center gap-2">{icon&&<span className="shrink-0 text-slate-400" aria-hidden="true">{icon}</span>}{selected?.badge&&<span className="shrink-0 rounded-md bg-indigo-50 px-1.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">{selected.badge}</span>}<span className={`truncate ${selected?'':'text-slate-500 dark:text-slate-400'}`}>{selected?.label||placeholder}</span></span>
        <ChevronDown aria-hidden="true" className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${open?'rotate-180':''}`}/>
      </button>
      {selected&&allowClear&&!disabled&&<button type="button" aria-label={`Xóa lựa chọn${label?` ${label}`:''}`} onClick={()=>{onChange('');close(true);}} className="absolute right-8 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"><X aria-hidden="true" className="h-4 w-4"/></button>}
    </div>
    {errorMessage&&<p id={errorId} className="flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400"><AlertCircle aria-hidden="true" className="h-3.5 w-3.5"/>{errorMessage}</p>}
    {open&&!disabled&&position&&createPortal(<div ref={popupRef} onKeyDown={keyboard} className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-xl dark:border-slate-700 dark:bg-[#111827] dark:text-slate-100" style={{position:'fixed',zIndex:10000,left:position.left,top:position.side==='above'?undefined:position.top,bottom:position.side==='above'?window.innerHeight-position.top-position.maxHeight:undefined,width:position.width,maxHeight:position.maxHeight}}>
      <div className="shrink-0 border-b border-slate-100 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="relative"><Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"/><input ref={inputRef} role="combobox" aria-label={searchPlaceholder} aria-autocomplete="list" aria-expanded="true" aria-controls={listId} aria-activedescendant={activeId} value={search} onChange={event=>{setSearch(event.target.value);setHighlight(-1);}} placeholder={searchPlaceholder} className="min-h-10 w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none placeholder:text-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 dark:border-slate-700 dark:bg-[#111827] dark:text-white dark:placeholder:text-slate-400"/></div>
        <p aria-live="polite" className="mt-2 px-1 text-xs text-slate-500 dark:text-slate-400">{search?`${filtered.length} / ${options.length} kết quả`:`${options.length} lựa chọn`}</p>
      </div>
      <div id={listId} role="listbox" aria-labelledby={label?labelId:undefined} aria-label={label?undefined:placeholder} className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5">
        {!filtered.length?<div className="px-5 py-8 text-center"><Search aria-hidden="true" className="mx-auto mb-2 h-6 w-6 text-slate-300 dark:text-slate-600"/><p className="text-sm text-slate-500 dark:text-slate-400">{emptyMessage}</p>{search&&<p className="mt-1 text-xs text-slate-500">Thử tìm theo tên hoặc mã số.</p>}</div>:filtered.map((option,index)=><div key={option.value} id={`${id}-option-${index}`} role="option" aria-selected={option.value===value} aria-disabled={option.disabled||undefined} onPointerDown={event=>event.preventDefault()} onClick={()=>choose(option)} onPointerMove={()=>{if(!option.disabled)setHighlight(index);}} className={`flex min-h-11 items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm ${option.disabled?'cursor-not-allowed text-slate-400 opacity-60':option.value===value?'cursor-pointer bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300':active===index?'cursor-pointer bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white':'cursor-pointer text-slate-800 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800/60'}`}>
          <span className="flex min-w-0 flex-1 items-center gap-2.5">{option.badge&&<span className={`shrink-0 rounded-md px-2 py-1 text-xs font-semibold ${option.value===value?'bg-indigo-600 text-white':'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>{option.badge}</span>}<span className="min-w-0 flex-1"><span className="block break-words font-medium leading-5">{option.label}</span>{option.subLabel&&<span className="mt-0.5 block break-words text-xs leading-4 text-slate-500 dark:text-slate-400">{option.subLabel}</span>}</span></span>
          <span className="flex shrink-0 items-center gap-2">{option.count!==undefined&&<span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">{option.count}</span>}{option.value===value&&<Check aria-hidden="true" className="h-4 w-4 text-indigo-600 dark:text-indigo-400"/>}</span>
        </div>)}
      </div>
    </div>,document.body)}
  </div>;
}
