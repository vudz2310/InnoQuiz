export function selectPopoverPosition(rect: Pick<DOMRect, 'left'|'right'|'top'|'bottom'|'width'>, viewportWidth: number, viewportHeight: number) {
  const margin=8, gap=8, desiredHeight=360;
  const below=Math.max(0,viewportHeight-margin-rect.bottom-gap);
  const above=Math.max(0,rect.top-margin-gap);
  const side=below>=desiredHeight||below>=above?'below':'above';
  const maxHeight=Math.min(desiredHeight,side==='below'?below:above);
  const width=Math.min(Math.max(rect.width,240),Math.max(0,viewportWidth-margin*2));
  const left=Math.max(margin,Math.min(rect.left,viewportWidth-margin-width));
  return {left,width,maxHeight,top:side==='below'?rect.bottom+gap:Math.max(margin,rect.top-gap-maxHeight),side};
}
export function nextEnabledIndex(options: ReadonlyArray<{disabled?:boolean}>, current:number, direction:1|-1) {
  for(let step=1;step<=options.length;step++) {
    const index=(current+direction*step+options.length*2)%options.length;
    if(!options[index].disabled)return index;
  }
  return -1;
}
