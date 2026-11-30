const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('literDesktop',{
 openProject:()=>ipcRenderer.invoke('liter:open'),
 saveProject:request=>ipcRenderer.invoke('liter:save',request),
 saveHTML:html=>ipcRenderer.invoke('liter:html',html),
 tools:()=>ipcRenderer.invoke('liter:tools'),
 build:request=>ipcRenderer.invoke('liter:build',request),
 cancelBuild:()=>ipcRenderer.invoke('liter:cancel'),
 onLog:fn=>{if(typeof fn==='function')ipcRenderer.on('liter:log',(_,s)=>fn(s))}
});
