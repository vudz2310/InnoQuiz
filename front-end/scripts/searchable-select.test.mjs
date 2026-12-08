import assert from 'node:assert/strict';
import {createServer} from 'vite';
const server=await createServer({server:{middlewareMode:true},appType:'custom'});
try {
  const {selectPopoverPosition,nextEnabledIndex}=await server.ssrLoadModule('/src/components/ui/select-geometry.ts');
  const below=selectPopoverPosition({left:50,right:350,top:50,bottom:94,width:300},800,700);
  assert.equal(below.top,102); assert.equal(below.left,50); assert.equal(below.width,300);assert.equal(below.side,'below');
  const above=selectPopoverPosition({left:600,right:900,top:600,bottom:644,width:300},800,700);
  assert.equal(above.side,'above');assert.ok(above.top>=8);assert.ok(above.left+above.width<=792);assert.ok(above.top+above.maxHeight<=592);
  const narrow=selectPopoverPosition({left:-10,right:500,top:100,bottom:144,width:510},320,300);
  assert.equal(narrow.width,304);assert.equal(narrow.left,8);assert.ok(narrow.top+narrow.maxHeight<=292);
  const options=[{disabled:true},{},{disabled:true},{}];
  assert.equal(nextEnabledIndex(options,-1,1),1);assert.equal(nextEnabledIndex(options,1,1),3);assert.equal(nextEnabledIndex(options,3,1),1);assert.equal(nextEnabledIndex(options,1,-1),3);assert.equal(nextEnabledIndex([{disabled:true}],-1,1),-1);
  console.log('Popover viewport placement, flipping and disabled keyboard navigation passed.');
}finally{await server.close();}
