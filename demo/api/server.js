import http from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const here=dirname(fileURLToPath(import.meta.url));

const medicines = [
  {medicine_id:"DEMO-001",medicine_name:"Paracetamol 500 mg",manufacturer:"Demo Healthcare Ltd.",composition:"Paracetamol 500 mg",seo_slug:"paracetamol-500-mg",seo_title:"Paracetamol 500 mg: Medicine Information",meta_description:"Demo information about Paracetamol 500 mg.",description:"Sample catalogue entry for demonstration only. This is not clinical guidance.",uses:"Example use information only; confirm suitability with a qualified healthcare professional.",benefits:"No treatment claims are made in this demo record.",side_effects:"Potential side effects vary. Refer to an approved product leaflet and consult a clinician.",how_to_use:"Use only as directed by a qualified healthcare professional and the approved product label.",storage:"Follow the storage instructions on the product packaging.",is_published:true,source_cleared:true,content_review_status:"APPROVED",rag_status:"PENDING"},
  {medicine_id:"DEMO-002",medicine_name:"Cetirizine 10 mg",manufacturer:"Demo Pharma",composition:"Cetirizine 10 mg",seo_slug:"cetirizine-10-mg",seo_title:"Cetirizine 10 mg: Medicine Information",meta_description:"Demo information about Cetirizine 10 mg.",description:"Sample catalogue entry for demonstration only. Verify all information against authoritative sources.",uses:"Example information only. Ask a pharmacist or doctor whether this medicine is appropriate.",benefits:"No efficacy claims are made in this demo record.",side_effects:"Side effects depend on the individual. Consult the approved leaflet and a healthcare professional.",how_to_use:"Follow the label and the advice of your healthcare professional.",storage:"Store as directed on the product packaging.",is_published:true,source_cleared:true,content_review_status:"APPROVED",rag_status:"PENDING"},
  {medicine_id:"DEMO-003",medicine_name:"ORS Sachet",manufacturer:"Sample Life Sciences",composition:"Oral rehydration salts",seo_slug:"ors-sachet",seo_title:"ORS Sachet: Medicine Information",meta_description:"Demo information about an ORS sachet.",description:"Sample catalogue entry for demonstration only.",uses:"General product information only. Seek medical advice when symptoms are severe or persistent.",benefits:"No treatment claims are made in this demo record.",side_effects:"Follow the approved product information and consult a clinician if concerned.",how_to_use:"Prepare and use exactly as directed on the packet or by a healthcare professional.",storage:"Keep in the original packaging and follow the label.",is_published:false,source_cleared:false,content_review_status:"PENDING",rag_status:"PENDING"}
];
const send=(res,status,data)=>{res.writeHead(status,{"Content-Type":"application/json","Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET,PUT,OPTIONS","Access-Control-Allow-Headers":"Content-Type"});res.end(JSON.stringify(data));};
const server=http.createServer(async(req,res)=>{
 if(req.method==="OPTIONS"){send(res,204,{});return;}
 const url=new URL(req.url,"http://localhost");
 if(req.method==="GET"&&url.pathname==="/"){try{const html=await readFile(resolve(here,"../web/index.html"));res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"});res.end(html);}catch{send(res,500,{message:"Demo page unavailable"});}return;}
 if(req.method==="GET"&&url.pathname==="/health"){send(res,200,{ok:true,mode:"isolated-demo",database:"none",records:medicines.length});return;}
 if(req.method==="GET"&&url.pathname==="/api/medicine-information"){
  const q=(url.searchParams.get("q")||"").toLowerCase();
  const rows=medicines.filter(m=>m.is_published&&(!q||m.medicine_name.toLowerCase().includes(q)||m.composition.toLowerCase().includes(q)));
  send(res,200,{medicines:rows,pagination:{total:rows.length,page:1,limit:50}});return;
 }
 if(req.method==="GET"&&url.pathname.startsWith("/api/medicine-information/")){
  const slug=decodeURIComponent(url.pathname.split("/").pop());
  const medicine=medicines.find(m=>m.seo_slug===slug&&m.is_published);
  send(res,medicine?200:404,medicine?{medicine}:{message:"Medicine information unavailable"});return;
 }
 if(req.method==="GET"&&url.pathname==="/api/admin/medicine-information/dashboard"){
  const total=medicines.length,published=medicines.filter(m=>m.is_published).length;
  send(res,200,{stats:{total,published,unpublished:total-published,rag_indexed:0,rag_processing:0,rag_failed:0,seo_incomplete:medicines.filter(m=>!m.seo_slug||!m.seo_title||!m.meta_description).length,content_pending:medicines.filter(m=>m.content_review_status!=="APPROVED").length}});return;
 }
 if(req.method==="GET"&&url.pathname==="/api/admin/medicine-information"){
  send(res,200,{medicines,pagination:{total:medicines.length,page:1,limit:50}});return;
 }
 if(req.method==="PUT"&&url.pathname.startsWith("/api/admin/medicine-information/")){
  const id=decodeURIComponent(url.pathname.split("/").pop());let body="";
  req.on("data",chunk=>body+=chunk);req.on("end",()=>{try{const patch=JSON.parse(body||"{}");const item=medicines.find(m=>m.medicine_id===id);if(!item){send(res,404,{message:"Not found"});return;}Object.assign(item,{description:patch.description??item.description,uses:patch.uses??item.uses,benefits:patch.benefits??item.benefits,side_effects:patch.side_effects??item.side_effects,how_to_use:patch.how_to_use??item.how_to_use,storage:patch.storage??item.storage,seo_slug:patch.seo_slug??item.seo_slug,seo_title:patch.seo_title??item.seo_title,meta_description:patch.meta_description??item.meta_description});send(res,200,{medicine:item});}catch{send(res,400,{message:"Invalid JSON"});}});return;
 }
 if(req.method==="PUT"&&url.pathname==="/api/admin/medicine-information/bulk-unpublish"){
  let body="";req.on("data",chunk=>body+=chunk);req.on("end",()=>{try{const ids=JSON.parse(body||"{}").medicine_ids||[];for(const m of medicines)if(ids.includes(m.medicine_id))m.is_published=false;send(res,200,{updated:ids.length});}catch{send(res,400,{message:"Invalid JSON"});}});return;
 }
 send(res,404,{message:"Not found"});
});
const port=process.env.PORT||10000;
server.listen(port,"0.0.0.0",()=>console.log("PillNow isolated demo API listening on "+port));
