import assert from "node:assert/strict";

// Uses new all-AI rooms only; no accounts, existing rooms, or injected game state.
const endpoint = process.env.TEST_HTTP_URL || "http://127.0.0.1:18081/";
for (const count of [5, 8]) {
  const modeId = `dynasty_${count}`;
  const roles = count === 5 ? ["KING", "LOYALIST", "REBEL", "REBEL", "SPY"]
    : ["KING", "LOYALIST", "LOYALIST", "REBEL", "REBEL", "REBEL", "REBEL", "SPY"];
  const roomId = `final_roles_${Date.now().toString(36)}_${count}`;
  async function request(action, seat = 1) {
    const response = await fetch(endpoint, {
      method:"POST", headers:{"Content-Type":"application/json"}, signal:AbortSignal.timeout(20000),
      body:JSON.stringify({ action, roomId, seat, modeId, ...(action === "INIT_GAME" ? {
        players:roles.map((role,i) => ({seat:i+1, heroId:"HERO_2", isAI:true, role, userName:`Role check ${i+1}`})),
      } : {}) }),
    });
    const body = await response.json();
    assert.ok(response.ok && body.success, body.error || `HTTP ${response.status}`);
    return body.state;
  }
  let state = await request("INIT_GAME");
  const deadline = Date.now() + 45000;
  while (state.status !== "FINISHED" && Date.now() < deadline) {
    if (state.status === "PLAYING") for (const player of state.players) {
      if (player.seat !== 1 && player.isAlive) assert.equal(player.role, "", "Living opponents remain private during play");
    }
    await new Promise(resolve => setTimeout(resolve, 1000));
    state = await request("GET_STATE");
  }
  assert.equal(state.status, "FINISHED", "All-AI fixture must finish");
  assert.ok(state.players.some(player => player.isAlive && player.seat !== 1), "Exercise a living opponent's final role");
  for (const seat of [1, 2]) {
    const snapshot = await request("GET_STATE", seat);
    assert.deepEqual(snapshot.players.map(player => player.role), roles, `Every true role must be public after ${modeId} finishes`);
  }
  console.log(`PASS online ${modeId}: all ${count} final roles visible to different viewers`);
}
