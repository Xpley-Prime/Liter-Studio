'use strict';
// A test that explicitly tears down its isolated Electron process should not
// block on Studio's native discard dialog. Ordinary user closes are unaffected.
const playwright = require('playwright-core');
const _electron = {
 async launch(options){
  const app = await playwright._electron.launch(options);
  const close = app.close.bind(app);
  app.close = async () => {
   // Native Electron and Playwright can both answer beforeunload. Retire
   // scenario-specific dialog handlers before the process starts closing.
   for(const page of app.windows())page.removeAllListeners('dialog');
   await app.evaluate(({dialog})=>{
    const ask=dialog.showMessageBoxSync;
    dialog.showMessageBoxSync=function(win,options){
     if(options?.buttons?.[1]==='Закрыть без сохранения')return 1;
     return ask.apply(this,arguments);
    };
   }).catch(()=>{});
   return close();
  };
  return app;
 }
};
module.exports={chromium:playwright.chromium,_electron};
