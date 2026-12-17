// Run once with APPWRITE_GUILD_KEY set and database game already provisioned.
const key=process.env.APPWRITE_GUILD_KEY;
if(!key) throw Error("Set APPWRITE_GUILD_KEY before running setup.");
const base=(process.env.APPWRITE_ENDPOINT||"https://sgp.cloud.appwrite.io/v1")+"/databases/game/collections";
async function call(path,body) {
  const response=await fetch(base+path,{method:body?"POST":"GET",headers:{"Content-Type":"application/json","X-Appwrite-Key":key,"X-Appwrite-Project":process.env.APPWRITE_PROJECT||"6a885457002da3f3d47e"},...(body?{body:JSON.stringify(body)}:{})});
  if(!response.ok && !(body && response.status===409)) throw Error(path+" "+response.status);
  return response.json();
}
for(const id of ["guilds","guild_members"]) {
  await call("",{collectionId:id,name:id,permissions:[],documentSecurity:false});
  const collection=await call("/"+id);
  if(collection.$permissions?.length || collection.documentSecurity) throw Error("Private collections required: "+id);
  const attrs=[["data","string",{size:16000,required:true}]];
  if(id==="guild_members") attrs.push(["score","integer",{required:false,default:0}],["displayName","string",{required:false,size:128}]);
  for(const [key,type,opts] of attrs) {
    await call("/"+id+"/attributes/"+type,{key,...opts});
    for(let i=0;i<60;i++){
      const attr=await call("/"+id+"/attributes/"+key);
      if(attr.status==="available") break;
      if(i===59 || attr.status==="failed") throw Error("Attribute unavailable: "+key);
      await new Promise(r=>setTimeout(r,1000));
    }
  }
  if(id==="guild_members") {
    await call("/"+id+"/indexes",{key:"boss_score",type:"key",attributes:["score"],orders:["DESC"]});
    for(let i=0;i<60;i++){
      const index=await call("/"+id+"/indexes/boss_score");
      if(index.status==="available") break;
      if(i===59 || index.status==="failed") throw Error("Index unavailable: boss_score");
      await new Promise(r=>setTimeout(r,1000));
    }
  }
}
console.log("Guild collections ready.");
