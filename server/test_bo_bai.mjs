import assert from "node:assert/strict";
import {createDeck} from "./functions/game-engine/src/deck.js";
for(const [size,slash,dodge] of [[104,34,14],[130,43,18],[208,68,28]]){
 const d=createDeck(size);assert.equal(d.length,size);
 assert.equal(d.filter(c=>[0,1,2].includes(c.subType)).length,slash);
 assert.equal(d.filter(c=>c.subType===3).length,dodge);
 assert.equal(new Set(d.map(c=>c.id)).size,size);
}
const names=new Set(createDeck(208).map(c=>c.name));
for(const n of ["Thủy Kích Bạch Đằng","Liêm Đao Đống Đa","Đoản Đao Lam Sơn","Giáp Tây Sơn","Thuyền Bạch Đằng","Hổ Phù Trần Triều","Khổ Nhục Kế","Tẩu Vi Thượng Sách","Phủ Để Trừu Tân"]) assert(names.has(n),n);
console.log("PASS bo bai recipe 104/130/208");
