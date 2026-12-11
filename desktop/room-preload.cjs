'use strict';
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('literRoomDesktop',{
 create:request=>ipcRenderer.invoke('liter:roomCreate',request),
 close:lease=>ipcRenderer.invoke('liter:roomClose',lease),
 info:lease=>ipcRenderer.invoke('liter:roomInfo',lease),
 kick:(lease,id)=>ipcRenderer.invoke('liter:roomKick',lease,id),
 password:(lease,value)=>ipcRenderer.invoke('liter:roomPassword',lease,value),
 access:(lease,value)=>ipcRenderer.invoke('liter:roomAccess',lease,value)
});
