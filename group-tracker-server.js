// Run with: node group-tracker-server.js
// Keep this file and group-tracker.html in the same folder.
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const page=path.join(__dirname,'group-tracker.html');
const store=path.join(__dirname,'group-tracker-records.json');
let records=[];
try{records=JSON.parse(fs.readFileSync(store,'utf8'))}catch(e){if(e.code!=='ENOENT')throw e}
function grouped(){
 const result=Object.create(null);
 for(const r of records){if(!result[r.nick])result[r.nick]=Object.create(null);result[r.nick][r.date]=r.entries}
 return result;
}
function json(res,code,value){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(value))}
http.createServer((req,res)=>{
 if(req.method==='GET'&&req.url==='/'){
  const html=fs.readFileSync(page,'utf8').replace('const SHARED=false;','const SHARED=true;');
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html);return;
 }
 if(req.method==='GET'&&req.url==='/records'){json(res,200,grouped());return}
 if(req.method==='POST'&&req.url==='/records'){
  let body='';req.on('data',chunk=>{body+=chunk;if(body.length>100000)req.destroy()});
  req.on('end',()=>{
   try{
    const r=JSON.parse(body);
    if(typeof r.nick!=='string'||!r.nick.trim()||r.nick.length>60||!/^\d{4}-\d{2}-\d{2}$/.test(r.date)||!Array.isArray(r.entries)||r.entries.length!==12){json(res,400,{ok:false});return}
    const record={nick:r.nick.trim(),date:r.date,entries:r.entries.map(x=>({done:Boolean(x?.done),note:String(x?.note||'').slice(0,2000)}))};
    const next=records.filter(x=>x.nick!==record.nick||x.date!==record.date);next.push(record);
    fs.writeFileSync(store,JSON.stringify(next,null,2));records=next;json(res,200,{ok:true});
   }catch{json(res,400,{ok:false})}
  });return;
 }
 json(res,404,{ok:false});
}).listen(Number(process.env.PORT)||3000,()=>console.log('Групповой трекер запущен. Порт '+(process.env.PORT||3000)));
