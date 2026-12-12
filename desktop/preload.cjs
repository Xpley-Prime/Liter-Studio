const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('literDesktop',{
 openNetworkTest:request=>ipcRenderer.invoke('liter:openNetworkTest',request),
 closeNetworkTests:()=>ipcRenderer.invoke('liter:closeNetworkTests'),
 networkStart:request=>ipcRenderer.invoke('liter:networkStart',request),
 gameFileRead:extensions=>ipcRenderer.invoke('liter:gameFileRead',extensions),
 gameFileWrite:(name,bytes)=>ipcRenderer.invoke('liter:gameFileWrite',name,bytes),
 networkStop:lease=>ipcRenderer.invoke('liter:networkStop',lease),
 buildAddon:request=>ipcRenderer.invoke('liter:buildAddon',request),
 inspectAddon:bytes=>ipcRenderer.invoke('liter:inspectAddon',bytes),
 nextFile:()=>ipcRenderer.invoke('liter:nextFile'),
 finishFile:(ticket,opened)=>ipcRenderer.invoke('liter:finishFile',ticket,opened),
 onFileAvailable:fn=>{if(typeof fn==='function')ipcRenderer.on('liter:fileAvailable',()=>fn())},
 libraryList:()=>ipcRenderer.invoke('liter:libraryList'),
 libraryGet:id=>ipcRenderer.invoke('liter:libraryGet',id),
 libraryBackup:id=>ipcRenderer.invoke('liter:libraryBackup',id),
 libraryPut:r=>ipcRenderer.invoke('liter:libraryPut',r),
 libraryDelete:id=>ipcRenderer.invoke('liter:libraryDelete',id),
 libraryTrashList:()=>ipcRenderer.invoke('liter:libraryTrashList'),
 libraryTrashGet:id=>ipcRenderer.invoke('liter:libraryTrashGet',id),
 libraryPath:()=>ipcRenderer.invoke('liter:libraryPath'),
 libraryDefault:()=>ipcRenderer.invoke('liter:libraryDefault'),
 libraryFolder:()=>ipcRenderer.invoke('liter:libraryFolder'),
 openProject:()=>ipcRenderer.invoke('liter:open'),
 saveProject:request=>ipcRenderer.invoke('liter:save',request),
 saveHTML:html=>ipcRenderer.invoke('liter:html',html),
 saveArchive:(bytes,name)=>ipcRenderer.invoke('liter:archive',bytes,name),
 tools:()=>ipcRenderer.invoke('liter:tools'),
 build:request=>ipcRenderer.invoke('liter:build',request),
 cancelBuild:()=>ipcRenderer.invoke('liter:cancel'),
 onLog:fn=>{if(typeof fn==='function')ipcRenderer.on('liter:log',(_,s)=>fn(s))}
});

contextBridge.exposeInMainWorld('literRoomDesktop',{
 discover:request=>ipcRenderer.invoke('liter:roomDiscover',request),
 cancelDiscovery:id=>ipcRenderer.invoke('liter:roomCancelDiscovery',id),
 create:request=>ipcRenderer.invoke('liter:roomCreate',request),
 close:lease=>ipcRenderer.invoke('liter:roomClose',lease),
 info:lease=>ipcRenderer.invoke('liter:roomInfo',lease),
 kick:(lease,id)=>ipcRenderer.invoke('liter:roomKick',lease,id),
 password:(lease,value)=>ipcRenderer.invoke('liter:roomPassword',lease,value),
 access:(lease,value)=>ipcRenderer.invoke('liter:roomAccess',lease,value)
});
