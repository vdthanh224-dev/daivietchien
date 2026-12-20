// Run once with a schema-admin key and the existing TablesDB database game.
const key=process.env.APPWRITE_GUILD_SETUP_KEY;
if(!key) throw Error("Set APPWRITE_GUILD_SETUP_KEY before running setup.");
const base=(process.env.APPWRITE_ENDPOINT||"https://sgp.cloud.appwrite.io/v1")+"/tablesdb/game/tables";
async function call(path,body) {
  const response=await fetch(base+path,{method:body?"POST":"GET",headers:{"Content-Type":"application/json","X-Appwrite-Key":key,"X-Appwrite-Project":process.env.APPWRITE_PROJECT||"6a885457002da3f3d47e"},...(body?{body:JSON.stringify(body)}:{})});
  if(!response.ok && !(body && response.status===409)) throw Error(path+" "+response.status);
  return response.json();
}
for(const id of ["guilds","guild_members"]) {
  await call("",{tableId:id,name:id,permissions:[],rowSecurity:false});
  const table=await call("/"+id);
  if(table.$permissions?.length || table.rowSecurity) throw Error("Private table required: "+id);
  const columns=[["data","mediumtext",{required:true}]];
  if(id==="guild_members") columns.push(["score","integer",{required:false,default:0}],["displayName","varchar",{required:false,size:128}]);
  for(const [key,type,opts] of columns) {
    await call("/"+id+"/columns/"+type,{key,...opts});
    for(let i=0;i<60;i++){
      const column=await call("/"+id+"/columns/"+key);
      if(column.status==="available") {
        if(column.type!==type || column.required!==opts.required) throw Error("Unexpected column schema: "+key);
        break;
      }
      if(i===59 || column.status==="failed") throw Error("Column unavailable: "+key);
      await new Promise(r=>setTimeout(r,1000));
    }
  }
  if(id==="guild_members") {
    await call("/"+id+"/indexes",{key:"boss_score",type:"key",columns:["score"],orders:["DESC"]});
    for(let i=0;i<60;i++){
      const index=await call("/"+id+"/indexes/boss_score");
      if(index.status==="available") break;
      if(i===59 || index.status==="failed") throw Error("Index unavailable: boss_score");
      await new Promise(r=>setTimeout(r,1000));
    }
  }
}
console.log("Guild tables ready.");
