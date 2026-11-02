(function(){
 'use strict';
 var root=document.getElementById('site-footer');if(!root)return;
 var metaURL=new URL('../site-meta.json',document.currentScript.src).href;
 function yearCN(){return new Intl.DateTimeFormat('en',{timeZone:'Asia/Shanghai',year:'numeric'}).format(new Date());}
 function updateYear(){root.querySelectorAll('[data-copyright-year]').forEach(function(e){e.textContent=String(Math.max(2019,Number(yearCN())));});}
 async function updateModified(){try{var res=await fetch(metaURL,{cache:'no-store'});if(!res.ok)return;var data=await res.json();if(data.schemaVersion!==1||!/^\d{4}-\d{2}-\d{2}$/.test(data.updatedDate)||!Number.isFinite(Date.parse(data.updatedAt)))return;root.querySelectorAll('[data-site-updated]').forEach(function(e){e.dateTime=data.updatedDate;e.textContent=data.updatedDate;});}catch(_){/* Keep the last verified build date offline. */}}
 function refresh(){updateYear();updateModified();}refresh();
 document.addEventListener('visibilitychange',function(){if(!document.hidden)refresh();});
 window.setInterval(refresh,60000);
})();
