import assert from "node:assert/strict";
import fs from "node:fs";
import { saveFriends, loadFriends, friendStateId } from "./friend_store.js";
let pass=0; const ok=(c,l)=>{assert.ok(c,l);pass++;console.log("PASS",l);};
const rows=new Map();
const db={transaction:async fn=>fn({get:async(c,id)=>rows.get(c+":"+id)||null,put:async(c,id,v)=>rows.set(c+":"+id,v)})};
rows.set("guilds:"+friendStateId("A"),{friends:["C","D","E"],incoming:[],blocked:[]});
// RAM rỗng sau restart, B chấp nhận: save chỉ [B] phải hợp nhất nguyên tử giữ C,D,E
await saveFriends(db,"A",{friends:["B"]});
ok((await loadFriends(db,"A")).friends.sort().join()==="B,C,D,E","restart accept không xóa bạn cũ");
await saveFriends(db,"A",{exact:true,friends:["C","D"]});
ok((await loadFriends(db,"A")).friends.join()==="C,D","exact hủy bạn xóa thật");
// lệch một chiều: A có X, X không có A -> save X không tự khôi phục A
rows.set("guilds:"+friendStateId("X"),{friends:[],incoming:[],blocked:[]});
await saveFriends(db,"X",{friends:["Y"]});
ok(!(await loadFriends(db,"X")).friends.includes("A"),"lệch một chiều không khôi phục mù");
const src=fs.readFileSync(new URL("./server.js",import.meta.url),"utf8");
ok(src.includes("ensureFriendsLoaded(request.fromUserId)")&&src.includes("ensureFriendsLoaded(targetId)"),"ensure cả hai phía trước mutation");
console.log(pass+" PASS");
