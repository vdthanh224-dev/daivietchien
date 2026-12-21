extends Node

signal connection_established()
signal connection_closed()
signal game_state_updated(state: Dictionary)
signal action_received(delta: Dictionary)
signal log_received(text: String)
signal player_joined(seat: int, active_seats: Array)
signal error_received(message: String)
signal draft_state_updated(draft_data: Dictionary)
signal draft_completed(battle_data: Dictionary)
signal draft_joined(assigned_seat: int)
signal draft_hover_updated(seat: int, hero_id: int, hero_name: String)
signal ping_updated(ping_ms: int)
signal social_list_updated(friends: Array, incoming: Array)
signal social_search_completed(results: Array)
signal social_error(message: String)
signal chat_message_received(message: Dictionary)
signal chat_history_received(channel: String, target_room: String)
signal chat_error(channel: String, message: String)
signal custom_room_updated(room: Dictionary, extra: Dictionary)
signal custom_room_error(message: String)
signal custom_room_closed(code: String, reason: String)
signal custom_room_started(payload: Dictionary)
signal custom_room_matchmaking(payload: Dictionary)
signal custom_room_party_redirect(code: String, match_room_id: String)

const CHAT_HISTORY_LIMIT: int = 50
const LOBBY_CHAT_CACHE_FILE := "user://lobby_chat_cache.json"
var chat_messages: Dictionary = {}
var _pending_chat_channels: Array[String] = []
var _chat_unavailable: bool = false
const CHAT_UNAVAILABLE_MESSAGE := "Máy chủ chưa cập nhật chat. Tin nhắn chưa được gửi."

const CANDIDATE_SERVERS: Array[Dictionary] = [
	# Draft and battle state must use one shared online authority. There is no
	# localhost/LAN fallback because separate local processes do not share rooms.
	# Render container keeps the entire match in a single shared memory state.
	{ "type": "RENDER_CLOUD", "name": "Máy Chủ Đám Mây (Render)", "url": "wss://daivietchien.onrender.com", "timeout": 30.0 }
]

const CLOUD_SERVER_URL: String = "wss://daivietchien.onrender.com"
@export var server_url: String = CLOUD_SERVER_URL
@export var auto_reconnect: bool = true

var socket: WebSocketPeer = WebSocketPeer.new()
var is_connected_to_server: bool = false
var room_id: String = ""
var my_seat: int = 1
var seat_is_explicit: bool = false
var active_mode_id: String = "2v2"
var pending_draft_opening := false
var return_battle_mode := ""
var queue_next_match := false
var last_state: Dictionary = {}
var campaign_mode := false
var campaign_role := "attack"
var campaign_state: Dictionary = {}
var _campaign_request_busy := false
var _campaign_action_queue: Array[Dictionary] = []
var _campaign_last_action_seq := -1
var _campaign_stream_ready := false
var _campaign_subscribe_at := 0
var _campaign_last_reply_at := 0
var _campaign_subscribing := false
var _campaign_generation := 0
var _campaign_retired_rooms: Array[String] = []
var last_heartbeat_time: float = 0.0
var last_processed_action_seq: int = -1

const ACTIVE_MATCH_FILE := "user://active_match.json"
const ACTIVE_MATCH_TIMEOUT_SEC := 2700 # 45 phút

var current_ping: int = -1
var _ping_timer: float = 2.5
var _last_ping_send_time: int = 0
var _ping_awaiting_pong: bool = false

var active_server_type: String = "NONE" # "RENDER_CLOUD"
var active_server_name: String = ""
var active_server_url: String = ""
var candidate_index: int = 0
var is_scanning_candidates: bool = false
var candidate_timer: float = 0.0
var _retry_at_ms := 0
var _retry_delay_ms := 2500

var _instance_lock_server: TCPServer = null
var auto_instance_index: int = 1
var custom_room_state: Dictionary = {}
var screenshot_test_offline := "--screenshot-test-offline" in OS.get_cmdline_user_args()

func _detect_instance_index() -> int:
	var all_args = OS.get_cmdline_args() + OS.get_cmdline_user_args()
	for arg in all_args:
		if arg.begins_with("--seat=") or arg.begins_with("--tester="):
			var value = arg.substr(arg.find("=") + 1).to_int()
			if value >= 1 and value <= 8:
				seat_is_explicit = true
				return value

	if OS.has_feature("web"):
		seat_is_explicit = false
		return 1

	# Tự động nhận diện tối đa 8 cửa sổ khi chạy nhiều instance.
	for s in range(1, 9):
		var srv = TCPServer.new()
		var err = srv.listen(6010 + s, "127.0.0.1")
		if err == OK:
			_instance_lock_server = srv
			seat_is_explicit = true
			return s

	seat_is_explicit = false
	return 1

func _ready() -> void:
	auto_instance_index = _detect_instance_index()
	my_seat = auto_instance_index
	print("[NetworkClient] Khởi động... Cửa sổ: Ghế %d (Tester %d)" % [my_seat, my_seat])
	if OS.is_debug_build() or OS.has_feature("editor"):
		DisplayServer.window_set_title("Đại Việt Chiến - [CỬA SỔ %d - GHẾ %d]" % [my_seat, my_seat])
	if screenshot_test_offline or "--local-boss-draft-test" in OS.get_cmdline_user_args():
		set_process(false)
		return
	_load_server_config()
	_load_lobby_chat_cache()
	_start_priority_connection()

func is_connecting() -> bool:
	if is_scanning_candidates:
		return true
	if socket and socket.get_ready_state() == WebSocketPeer.STATE_CONNECTING:
		return true
	return false

func get_ping_ms() -> int:
	return current_ping

func _start_priority_connection() -> void:
	if screenshot_test_offline:
		return
	candidate_index = 0
	_try_candidate(0)

func _try_candidate(index: int) -> void:
	if index >= CANDIDATE_SERVERS.size():
		is_scanning_candidates = false
		is_connected_to_server = false
		active_server_type = "NONE"
		active_server_name = "Không có máy chủ"
		active_server_url = ""
		current_ping = -1
		_ping_awaiting_pong = false
		ping_updated.emit(-1)
		if socket:
			socket.close()
		_schedule_reconnect()
		print("[NetworkClient] ❌ Chưa kết nối được Render Cloud; sẽ tự động thử lại...")
		error_received.emit("Không thể kết nối đến Máy Chủ Trận Đấu online.")
		return

	candidate_index = index
	is_scanning_candidates = true
	candidate_timer = 0.0
	var cand = CANDIDATE_SERVERS[index]
	server_url = cand["url"]
	print("[NetworkClient] 🔍 [Ưu tiên %d/%d] Đang thử kết nối %s (%s)..." % [index + 1, CANDIDATE_SERVERS.size(), cand["name"], cand["url"]])

	if socket:
		socket.close()
	socket = WebSocketPeer.new()
	var err = socket.connect_to_url(server_url)
	if err != OK:
		print("[NetworkClient] ❌ Lỗi gọi connect_to_url: %d" % err)
		_on_candidate_failed("Mã lỗi kết nối: %d" % err)

func _on_candidate_failed(reason: String) -> void:
	current_ping = -1
	_ping_awaiting_pong = false
	ping_updated.emit(-1)
	if socket:
		socket.close()
	var cand = CANDIDATE_SERVERS[candidate_index] if candidate_index < CANDIDATE_SERVERS.size() else {}
	print("[NetworkClient] ❌ Kết nối tới %s thất bại: %s. Chuyển sang ưu tiên tiếp theo..." % [cand.get("name", "Server"), reason])
	_try_candidate(candidate_index + 1)

func _load_server_config() -> void:
	# Ignore old user:// settings and --server-url overrides. They can point
	# different clients at different authorities and split a draft room.
	server_url = CLOUD_SERVER_URL

func save_server_url(new_url: String) -> void:
	# Kept for compatibility with older UI scripts. The client is cloud-only.
	server_url = CLOUD_SERVER_URL
	print("[NetworkClient] Bỏ qua địa chỉ server tùy chỉnh; chỉ dùng Render Cloud.")
	connect_to_server(CLOUD_SERVER_URL)

func _schedule_reconnect() -> void:
	_retry_at_ms = Time.get_ticks_msec() + _retry_delay_ms
	_retry_delay_ms = mini(30000, 2 * _retry_delay_ms)

func connect_to_server(_url: String = "") -> void:
	if is_connected_to_server or is_connecting() or Time.get_ticks_msec() < _retry_at_ms:
		return
	_start_priority_connection()

func _process(delta: float) -> void:
	socket.poll()
	var state = socket.get_ready_state()
	if not campaign_mode and _campaign_stream_ready:
		stop_campaign_stream()
	if state != WebSocketPeer.STATE_OPEN:
		_campaign_stream_ready = false
		if campaign_mode:
			_campaign_request_busy = false
			_campaign_action_queue.clear()
			_campaign_subscribe_at = 0
	if campaign_mode and str(last_state.get("status", "")) != "FINISHED" and state == WebSocketPeer.STATE_OPEN and not screenshot_test_offline:
		var now_ms := Time.get_ticks_msec()
		if _campaign_stream_ready and now_ms - _campaign_last_reply_at > 10000:
			_campaign_stream_ready = false
			_campaign_subscribe_at = 0
		if now_ms >= _campaign_subscribe_at:
			start_campaign_stream()

	if state == WebSocketPeer.STATE_OPEN:
		if not is_connected_to_server:
			is_connected_to_server = true
			_pending_chat_channels.clear()
			_chat_unavailable = false
			is_scanning_candidates = false
			_ping_timer = 0.0
			candidate_timer = 0.0
			if candidate_index < CANDIDATE_SERVERS.size():
				var cand = CANDIDATE_SERVERS[candidate_index]
				active_server_type = cand["type"]
				active_server_name = cand["name"]
				active_server_url = cand["url"]
			print("[NetworkClient] ⚡ Đã kết nối thành công tới %s (%s)!" % [active_server_name, active_server_url])
			print("[NetworkClient] DRAFT authority: server=%s" % active_server_url)
			current_ping = 1
			ping_updated.emit(1)
			connection_established.emit()

		while socket.get_available_packet_count() > 0:
			var packet = socket.get_packet()
			var msg_text = packet.get_string_from_utf8()
			_handle_server_message(msg_text)

		_ping_timer += delta
		if _ping_timer >= 10.0:
			_ping_timer = 0.0
			_send_ping()

	elif state == WebSocketPeer.STATE_CONNECTING:
		candidate_timer += delta
		if is_scanning_candidates:
			var max_to = 12.0
			if candidate_index < CANDIDATE_SERVERS.size():
				max_to = float(CANDIDATE_SERVERS[candidate_index].get("timeout", 2.5))
			if candidate_timer >= max_to:
				_on_candidate_failed("Quá thời gian kết nối (Timeout %.1fs)" % max_to)

	elif state == WebSocketPeer.STATE_CLOSED:
		candidate_timer = 0.0
		if is_scanning_candidates:
			var code = socket.get_close_code()
			var reason = socket.get_close_reason()
			_on_candidate_failed("Đóng kết nối (Code %d, Reason: %s)" % [code, reason])
		elif is_connected_to_server:
			is_connected_to_server = false
			custom_room_state = {}
			current_ping = -1
			_ping_awaiting_pong = false
			_schedule_reconnect()
			ping_updated.emit(-1)
			var code = socket.get_close_code()
			var reason = socket.get_close_reason()
			print("[NetworkClient] Mất kết nối tới server. Code: %d, Reason: %s" % [code, reason])
			connection_closed.emit()
		elif auto_reconnect:
			connect_to_server()

func _send_ping() -> void:
	if socket.get_ready_state() != WebSocketPeer.STATE_OPEN:
		return
	_last_ping_send_time = Time.get_ticks_msec()
	_ping_awaiting_pong = true
	var ping_payload: Dictionary = {
		"action": "PING",
		"clientTime": _last_ping_send_time
	}
	if not room_id.is_empty():
		ping_payload["roomId"] = room_id
		ping_payload["seat"] = my_seat
	send_json(ping_payload)

func _handle_server_message(raw_json: String) -> void:
	var json = JSON.new()
	var parse_result = json.parse(raw_json)
	if parse_result != OK:
		print("[NetworkClient] Lỗi parse JSON từ server: ", json.get_error_message())
		return

	var data = json.get_data()
	if not data is Dictionary:
		return

	var msg_type = data.get("type", "")
	if msg_type == "CAMPAIGN_STATE":
		if not campaign_mode:
			return
		if not _campaign_stream_ready:
			_campaign_subscribe_at = Time.get_ticks_msec() + 600000
		_campaign_stream_ready = true
		_campaign_last_reply_at = Time.get_ticks_msec()
		if bool(data.get("actionComplete", false)):
			_campaign_request_busy = false
		if data.get("reply") is Dictionary:
			var applied := apply_campaign_reply(data.reply)
			if applied and data.reply.get("completedBattle") is Dictionary:
				stop_campaign_stream()
		if not _campaign_request_busy and not _campaign_action_queue.is_empty():
			_send_campaign_action(_campaign_action_queue.pop_front())
		return
	if msg_type == "CAMPAIGN_ERROR":
		_campaign_request_busy = false
		_campaign_action_queue.clear()
		if data.get("reply") is Dictionary:
			apply_campaign_reply(data.reply)
		else:
			_campaign_stream_ready = false
			_campaign_subscribe_at = Time.get_ticks_msec() + 5000
		error_received.emit(str(data.get("error", "Không cập nhật được trận xuất chinh.")))
		return

	if msg_type == "PONG":
		_retry_delay_ms = 2500
		var now = Time.get_ticks_msec()
		var client_time = int(data.get("clientTime", 0))
		if client_time > 0:
			current_ping = max(1, now - client_time)
		elif _last_ping_send_time > 0:
			current_ping = max(1, now - _last_ping_send_time)
		_ping_awaiting_pong = false
		ping_updated.emit(current_ping)
		return

	if msg_type == "FRIEND_LIST_UPDATE" or msg_type == "SOCIAL_REGISTERED":
		social_list_updated.emit(data.get("friends", []), data.get("incoming", []))
		return
	if msg_type == "FRIEND_SEARCH_RESULT":
		social_search_completed.emit(data.get("results", []))
		return
	if msg_type == "SOCIAL_ERROR":
		social_error.emit(str(data.get("error", "Lỗi hệ thống bạn bè")))
		return

	if msg_type == "CUSTOM_ROOM_STATE":
		var rm = data.get("room", {})
		if rm is Dictionary:
			custom_room_state = rm
		custom_room_updated.emit(custom_room_state, data)
		return
	if msg_type == "CUSTOM_ROOM_ERROR":
		custom_room_error.emit(str(data.get("error", "Lỗi phòng chờ")))
		return
	if msg_type == "CUSTOM_ROOM_CLOSED":
		custom_room_state = {}
		custom_room_closed.emit(str(data.get("code", "")), str(data.get("reason", "Phòng đã đóng")))
		return
	if msg_type == "CUSTOM_ROOM_STARTED":
		custom_room_state = {}
		custom_room_started.emit(data)
		return
	if msg_type == "CUSTOM_ROOM_MATCHMAKING":
		custom_room_matchmaking.emit(data)
		return
	if msg_type == "CUSTOM_ROOM_PARTY_REDIRECT":
		custom_room_party_redirect.emit(str(data.get("code", "")), str(data.get("matchRoomId", "")))
		return

	if msg_type == "CHAT_MESSAGE" or msg_type == "CHAT_HISTORY":
		var channel: String = str(data.get("channel", ""))
		var target_room: String = str(data.get("roomId", ""))
		if channel not in ["lobby", "battle"] or (channel == "battle" and target_room != room_id):
			return
		_pending_chat_channels.erase(channel)
		_chat_unavailable = false
		var key := _chat_key(channel, target_room)
		if msg_type == "CHAT_HISTORY":
			var incoming = data.get("messages", [])
			if not incoming is Array:
				return
			# Keep locally cached lobby messages if a restarted server temporarily returns an empty snapshot.
			if channel == "lobby" and incoming.is_empty() and not chat_messages.get(key, []).is_empty():
				chat_history_received.emit(channel, target_room)
				return
			chat_messages[key] = []
			for message in incoming.slice(-CHAT_HISTORY_LIMIT):
				if message is Dictionary:
					_cache_chat_message(key, message)
			if channel == "lobby":
				_save_lobby_chat_cache()
			chat_history_received.emit(channel, target_room)
		elif _cache_chat_message(key, data):
			if channel == "lobby":
				_save_lobby_chat_cache()
			chat_message_received.emit(data)
		return
	if msg_type == "CHAT_ERROR":
		_pending_chat_channels.erase(str(data.get("channel", "")))
		chat_error.emit(str(data.get("channel", "")), str(data.get("error", "Không thể gửi tin nhắn")))
		return
	# Older Render versions reject CHAT_SUBSCRIBE without echoing its action.
	# Route that response to chat so it cannot interrupt a battle or lock typing.
	if msg_type == "ERROR" and str(data.get("error", "")) == "Hành động không hợp lệ" and not _pending_chat_channels.is_empty():
		_chat_unavailable = true
		var pending_channels := _pending_chat_channels.duplicate()
		_pending_chat_channels.clear()
		for channel in pending_channels:
			chat_error.emit(channel, CHAT_UNAVAILABLE_MESSAGE)
		return

	if msg_type == "ERROR" and _ping_awaiting_pong:
		var err_str = str(data.get("error", ""))
		if err_str == "Thiếu roomId" or err_str == "Kết nối chưa tham gia phòng":
			var now = Time.get_ticks_msec()
			current_ping = max(1, now - _last_ping_send_time)
			_ping_awaiting_pong = false
			ping_updated.emit(current_ping)
			return

	if msg_type == "DRAFT_JOINED":
		var assigned_seat = int(data.get("assignedSeat", data.get("seat", 0)))
		if assigned_seat >= 1 and assigned_seat <= 8:
			my_seat = assigned_seat
			print("[NetworkClient] Server cấp ghế chọn tướng: Ghế %d" % my_seat)
			draft_joined.emit(my_seat)
		if data.get("slots", []) is Array and not data.get("slots", []).is_empty():
			draft_state_updated.emit(data)

	if msg_type == "PLAYER_JOINED":
		var j_seat = int(data.get("seat", 0))
		var active_s = data.get("activeSeats", [])
		player_joined.emit(j_seat, active_s)

	if msg_type == "DRAFT_STATE_UPDATE":
		draft_state_updated.emit(data)

	if msg_type == "DRAFT_HOVER_UPDATE":
		draft_hover_updated.emit(int(data.get("seat", 0)), int(data.get("heroId", 0)), str(data.get("heroName", "")))

	if msg_type == "DRAFT_COMPLETED":
		draft_completed.emit(data)

	if msg_type == "ERROR" or msg_type == "ACTION_REJECTED":
		var err_msg = str(data.get("error", "Lỗi không xác định"))
		print("[NetworkClient] Server phản hồi lỗi: ", err_msg)
		if err_msg.contains("không tồn tại") or err_msg.contains("đã kết thúc"):
			clear_active_match()
		error_received.emit(err_msg)

	var state_obj = data.get("state", data)
	if msg_type in ["STATE_SYNC", "STATE_SNAPSHOT", "STATE_UPDATE"] or (data.has("state") and data["state"] != null):
		if state_obj is Dictionary and not state_obj.is_empty():
			last_state = state_obj
			var st = str(state_obj.get("status", ""))
			if st == "FINISHED":
				clear_active_match()
			game_state_updated.emit(state_obj)

	var delta_obj = data.get("delta", null)
	if delta_obj == null and state_obj is Dictionary:
		delta_obj = state_obj.get("delta", null)
	if delta_obj != null:
		if delta_obj is Dictionary:
			var seq = int(delta_obj.get("actionSeq", -1))
			if seq > 0 and seq == last_processed_action_seq:
				pass # Đã xử lý action này trước đó, bỏ qua để chống lặp lại âm thanh / hành động
			else:
				if seq > 0:
					last_processed_action_seq = seq
				action_received.emit(delta_obj)
				if delta_obj.has("description"):
					log_received.emit(delta_obj["description"])

	if data.has("description"):
		log_received.emit(data["description"])

func send_json(dict: Dictionary) -> void:
	if campaign_mode and str(dict.get("action", "")) in ["GET_STATE", "PLAY_CARD", "RESPOND_ACTION", "USE_SKILL", "TOGGLE_SKILL", "END_TURN", "DISCARD_CARDS"]:
		_send_campaign_action(dict)
		return
	if _chat_unavailable and dict.get("action", "") == "CHAT_UNSUBSCRIBE":
		return
	if socket.get_ready_state() == WebSocketPeer.STATE_OPEN:
		var payload := dict.duplicate(true)
		var json_str = JSON.stringify(payload)
		socket.send_text(json_str)
	else:
		print("[NetworkClient] Cảnh báo: Socket chưa sẵn sàng để gửi!")

func _send_campaign_action(payload: Dictionary) -> void:
	if campaign_mode and bool(campaign_state.get("spectating", false)) and str(payload.get("action", "")) != "GET_STATE":
		return
	if _campaign_request_busy:
		if str(payload.get("action", "")) != "GET_STATE":
			_campaign_action_queue.append(payload.duplicate(true))
		return
	if _campaign_stream_ready and socket.get_ready_state() == WebSocketPeer.STATE_OPEN:
		if str(payload.get("action", "")) == "GET_STATE":
			return
		var message := payload.duplicate(true)
		message["battleAction"] = message.action
		message["action"] = "CAMPAIGN_ACTION"
		message["expectedVersion"] = int(last_state.get("version", 0))
		message["roomId"] = room_id
		_campaign_request_busy = true
		socket.send_text(JSON.stringify(message))
		return
	if not screenshot_test_offline:
		start_campaign_stream()
	if str(payload.get("action", "")) == "GET_STATE" and Time.get_ticks_msec() - _campaign_last_reply_at < 5000:
		return
	_campaign_request_busy = true
	var action := str(payload.get("action", ""))
	var request := {"action": "campaign_view", "activeBattle": true} if action == "GET_STATE" else payload.duplicate(true)
	if action != "GET_STATE":
		request["roomId"] = room_id
		request.erase("seat")
		request["battleAction"] = action
		request["action"] = "campaign_act"
		request["expectedVersion"] = int(last_state.get("version", 0))
	if not str(campaign_state.get("province", "")).is_empty():
		request["province"] = str(campaign_state.province)
	var generation := _campaign_generation
	var reply: Dictionary = await AuthManager.expedition_action(request)
	if generation != _campaign_generation:
		return
	_campaign_request_busy = false
	if not campaign_mode:
		_campaign_action_queue.clear()
		return
	if reply.has("error"):
		error_received.emit(str(reply.error))
		if action != "GET_STATE":
			_campaign_action_queue.clear()
			_send_campaign_action({"action": "GET_STATE"})
		return
	apply_campaign_reply(reply)
	_campaign_last_reply_at = Time.get_ticks_msec()
	if not _campaign_action_queue.is_empty():
		_send_campaign_action(_campaign_action_queue.pop_front())

func start_campaign_stream() -> void:
	if not campaign_mode or str(last_state.get("status", "")) == "FINISHED" or _campaign_subscribing or screenshot_test_offline or Time.get_ticks_msec() < _campaign_subscribe_at:
		return
	_campaign_subscribe_at = Time.get_ticks_msec() + 5000
	if socket.get_ready_state() != WebSocketPeer.STATE_OPEN:
		connect_to_server()
		return
	_campaign_subscribing = true
	var jwt: String = await AuthManager.expedition_jwt()
	_campaign_subscribing = false
	if not jwt.is_empty() and campaign_mode and socket.get_ready_state() == WebSocketPeer.STATE_OPEN:
		socket.send_text(JSON.stringify({"action":"CAMPAIGN_SUBSCRIBE", "accountJwt":jwt, "province":str(campaign_state.get("province", ""))}))
		_campaign_subscribe_at = Time.get_ticks_msec() + (600000 if _campaign_stream_ready else 5000)

func stop_campaign_stream() -> void:
	if _campaign_stream_ready and socket.get_ready_state() == WebSocketPeer.STATE_OPEN:
		socket.send_text(JSON.stringify({"action":"CAMPAIGN_UNSUBSCRIBE"}))
	_campaign_stream_ready = false
	_campaign_subscribe_at = 0
	_campaign_last_reply_at = 0
	_campaign_request_busy = false
	_campaign_generation += 1
	_campaign_action_queue.clear()

func apply_campaign_reply(reply: Dictionary, switching_view := false) -> bool:
	if switching_view:
		stop_campaign_stream()
		_campaign_retired_rooms.clear()
		room_id = ""
		last_state = {}
	var state: Variant = reply.get("completedBattle")
	if not (state is Dictionary):
		state = reply.get("battleState")
	if state is Dictionary:
		var incoming_room := str(state.get("roomId", ""))
		if incoming_room in _campaign_retired_rooms or (incoming_room == room_id and int(state.get("version", 0)) < int(last_state.get("version", 0))):
			return false
	var merged := campaign_state.duplicate()
	merged.merge(reply, true)
	campaign_state = merged
	if reply.get("wallet") is Dictionary:
		AuthManager.apply_guild_wallet(reply.wallet, int(reply.get("bossPoints", 0)))
	if bool(reply.get("needsHero", false)):
		my_seat = 0
		_campaign_action_queue.clear()
		game_state_updated.emit({})
		return true
	if state is Dictionary:
		var next_room := str(state.get("roomId", ""))
		var delta: Variant = state.get("delta")
		var seq := int(delta.get("actionSeq", -1)) if delta is Dictionary else -1
		if next_room != room_id:
			if room_id.begins_with("campaign:"):
				_campaign_retired_rooms.append(room_id)
				if _campaign_retired_rooms.size() > 100:
					_campaign_retired_rooms.pop_front()
			_campaign_action_queue.clear()
			_campaign_last_action_seq = seq
		last_state = state
		room_id = next_room
		my_seat = int(reply.get("seat", 1))
		active_mode_id = "campaign_1v1"
		game_state_updated.emit(state)
		if delta is Dictionary and seq > _campaign_last_action_seq:
			_campaign_last_action_seq = seq
			action_received.emit(delta)
	return true

func _chat_key(channel: String, target_room: String = "") -> String:
	return "lobby" if channel == "lobby" else "battle:" + target_room

func _cache_chat_message(key: String, message: Dictionary) -> bool:
	if not chat_messages.has(key):
		chat_messages[key] = []
	var messages: Array = chat_messages[key]
	var message_id: String = str(message.get("id", ""))
	for cached in messages:
		if not message_id.is_empty() and str(cached.get("id", "")) == message_id:
			return false
	messages.append(message.duplicate(true))
	if messages.size() > CHAT_HISTORY_LIMIT:
		messages.pop_front()
	return true

func get_chat_messages(channel: String) -> Array:
	return chat_messages.get(_chat_key(channel, room_id), []).duplicate(true)

func _can_persist_lobby_chat_cache() -> bool:
	return AuthManager == null or not AuthManager.disable_session_save

func _load_lobby_chat_cache() -> void:
	if not _can_persist_lobby_chat_cache() or not FileAccess.file_exists(LOBBY_CHAT_CACHE_FILE):
		return
	var file := FileAccess.open(LOBBY_CHAT_CACHE_FILE, FileAccess.READ)
	if not file:
		return
	var parsed = JSON.parse_string(file.get_as_text())
	file.close()
	if not parsed is Array:
		return
	var key := _chat_key("lobby")
	if not chat_messages.has(key):
		chat_messages[key] = []
	for message in parsed.slice(-CHAT_HISTORY_LIMIT):
		if message is Dictionary:
			_cache_chat_message(key, message)

func _save_lobby_chat_cache() -> void:
	if not _can_persist_lobby_chat_cache():
		return
	var key := _chat_key("lobby")
	var messages: Array = chat_messages.get(key, []).slice(-CHAT_HISTORY_LIMIT)
	var file := FileAccess.open(LOBBY_CHAT_CACHE_FILE, FileAccess.WRITE)
	if file:
		file.store_string(JSON.stringify(messages))
		file.close()

func request_chat_history(channel: String) -> void:
	if _chat_unavailable:
		chat_error.emit(channel, CHAT_UNAVAILABLE_MESSAGE)
		return
	if not _pending_chat_channels.has(channel):
		_pending_chat_channels.append(channel)
	var payload: Dictionary = {"action": "CHAT_SUBSCRIBE", "channel": channel}
	if channel == "battle":
		payload["roomId"] = room_id
	send_json(payload)

func _get_equipped_skins_map() -> Dictionary:
	if HeroDatabase and HeroDatabase.has_method("get_equipped_skins_map"):
		return HeroDatabase.get_equipped_skins_map()
	return {}

func _get_hero_equipped_skin_id(hero_id: int) -> String:
	if hero_id > 0 and HeroDatabase and HeroDatabase.has_method("get_equipped_skin_id"):
		return HeroDatabase.get_equipped_skin_id(hero_id)
	return "default"

func _build_social_chat_profile() -> Dictionary:
	var mil_pts: int = AuthManager.get_military_points() if AuthManager else 0
	var bg_hid: int = (AuthManager.current_profile_bg if AuthManager.current_profile_bg > 0 else 47) if AuthManager else 47
	return {
		"userId": AuthManager.current_user_id if AuthManager else "",
		"userName": AuthManager.current_user_name if AuthManager else "",
		"title": AuthManager.current_title if AuthManager else "",
		"profileBg": maxi(0, AuthManager.current_profile_bg) if AuthManager else 0,
		"avatarFrame": AuthManager.equipped_avatar_frame if AuthManager else "default",
		"profileBgSkinId": _get_hero_equipped_skin_id(bg_hid),
		"level": maxi(1, AuthManager.current_level) if AuthManager else 1,
		"exp": maxi(0, AuthManager.current_exp) if AuthManager else 0,
		"rankIndex": maxi(0, AuthManager.current_2v2_rank_index) if AuthManager else 0,
		"rankStars": maxi(0, AuthManager.current_2v2_stars) if AuthManager else 0,
		"rankAcc": maxi(0, AuthManager.current_2v2_accumulation_points) if AuthManager else 0,
		"militaryPoints": maxi(0, mil_pts),
		"wins": maxi(0, AuthManager.current_wins) if AuthManager else 0,
		"losses": maxi(0, AuthManager.current_losses) if AuthManager else 0,
		"generalsCount": maxi(1, AuthManager.current_generals.size()) if AuthManager else 1
	}

func send_chat_message(channel: String, text: String) -> bool:
	if not is_connected_to_server or socket.get_ready_state() != WebSocketPeer.STATE_OPEN:
		chat_error.emit(channel, "Mất kết nối máy chủ. Đang kết nối lại...")
		return false
	if _chat_unavailable:
		chat_error.emit(channel, CHAT_UNAVAILABLE_MESSAGE)
		return false
	text = text.strip_edges()
	if text.is_empty() or text.length() > 280:
		chat_error.emit(channel, "Nhập tin nhắn từ 1 đến 280 ký tự")
		return false
	var payload: Dictionary = _build_social_chat_profile()
	payload["action"] = "CHAT_SEND"
	payload["channel"] = channel
	payload["text"] = text
	if channel == "battle":
		payload["roomId"] = room_id
	send_json(payload)
	return true

func register_social_profile() -> void:
	if not AuthManager or AuthManager.current_user_id.is_empty():
		return
	var payload: Dictionary = _build_social_chat_profile()
	payload["action"] = "SOCIAL_REGISTER"
	send_json(payload)

func request_friend_list() -> void:
	if AuthManager and not AuthManager.current_user_id.is_empty():
		send_json({"action": "FRIEND_LIST", "userId": AuthManager.current_user_id})

func search_friends(query: String) -> void:
	if AuthManager and not AuthManager.current_user_id.is_empty():
		send_json({"action": "FRIEND_SEARCH", "userId": AuthManager.current_user_id, "query": query})

func send_friend_request(target_user_id: String) -> void:
	if AuthManager and not AuthManager.current_user_id.is_empty():
		send_json({"action": "FRIEND_REQUEST", "userId": AuthManager.current_user_id, "userName": AuthManager.current_user_name, "targetUserId": target_user_id})

func respond_friend_request(request_id: String, accept: bool) -> void:
	if AuthManager and not AuthManager.current_user_id.is_empty():
		send_json({"action": "FRIEND_RESPOND", "userId": AuthManager.current_user_id, "requestId": request_id, "accept": accept})

func get_party_session_user_id() -> String:
	var base_uid := AuthManager.current_user_id if AuthManager and not AuthManager.current_user_id.is_empty() else ""
	if OS.is_debug_build() or base_uid.is_empty():
		return (base_uid if not base_uid.is_empty() else "guest") + "_" + str(OS.get_process_id())
	return base_uid

func get_party_session_user_name() -> String:
	var uname := AuthManager.current_user_name if AuthManager and not AuthManager.current_user_name.is_empty() else ""
	if (uname == "" or uname == "Đại Tướng Quân") and AuthManager and not AuthManager.current_user_email.is_empty():
		uname = AuthManager.current_user_email.split("@")[0].to_upper()
	return uname if not uname.is_empty() else "Đại Tướng Quân"

func _custom_room_member_payload(action_name: String, extra: Dictionary = {}) -> Dictionary:
	var payload: Dictionary = _build_social_chat_profile()
	payload["action"] = action_name
	payload["userId"] = get_party_session_user_id()
	payload["userName"] = get_party_session_user_name()
	payload["rankPoints"] = (AuthManager.current_2v2_rank_index * 6 + AuthManager.current_2v2_stars) if AuthManager else 0
	for k in extra.keys():
		payload[k] = extra[k]
	return payload

func create_custom_room(mode_id: String = "2v2") -> bool:
	if not is_connected_to_server or socket.get_ready_state() != WebSocketPeer.STATE_OPEN:
		custom_room_error.emit("Chưa kết nối máy chủ Render. Vui lòng chờ một chút rồi thử lại.")
		return false
	send_json(_custom_room_member_payload("CUSTOM_ROOM_CREATE", {"modeId": mode_id}))
	return true

func join_custom_room(code: String) -> bool:
	if not is_connected_to_server or socket.get_ready_state() != WebSocketPeer.STATE_OPEN:
		custom_room_error.emit("Chưa kết nối máy chủ Render. Vui lòng chờ một chút rồi thử lại.")
		return false
	send_json(_custom_room_member_payload("CUSTOM_ROOM_JOIN", {"code": code.strip_edges()}))
	return true

func set_custom_room_mode(code: String, mode_id: String) -> void:
	if is_connected_to_server:
		send_json(_custom_room_member_payload("CUSTOM_ROOM_SET_MODE", {"code": code, "modeId": mode_id}))

func kick_custom_room_member(code: String, slot_number: int) -> void:
	if is_connected_to_server:
		send_json(_custom_room_member_payload("CUSTOM_ROOM_KICK", {"code": code, "slotNumber": slot_number}))

func leave_custom_room(code: String = "") -> void:
	var target_code := code if not code.is_empty() else str(custom_room_state.get("code", ""))
	if target_code.is_empty():
		return
	custom_room_state = {}
	if is_connected_to_server:
		send_json(_custom_room_member_payload("CUSTOM_ROOM_LEAVE", {"code": target_code}))

func start_custom_room(code: String) -> void:
	if not is_connected_to_server or socket.get_ready_state() != WebSocketPeer.STATE_OPEN:
		custom_room_error.emit("Mất kết nối máy chủ Render.")
		return
	send_json(_custom_room_member_payload("CUSTOM_ROOM_START", {"code": code}))

func cancel_custom_room_match(code: String) -> void:
	if not code.is_empty() and is_connected_to_server:
		send_json(_custom_room_member_payload("CUSTOM_ROOM_CANCEL_MATCH", {"code": code}))

func redirect_custom_room_match(code: String, new_match_room_id: String) -> void:
	if not code.is_empty() and not new_match_room_id.is_empty() and is_connected_to_server:
		send_json(_custom_room_member_payload("CUSTOM_ROOM_REDIRECT_MATCH", {"code": code, "newMatchRoomId": new_match_room_id}))

func send_join_draft(target_room: String, seat: int, user_id: String, user_name: String, slots_data: Array = [], mode_id: String = "2v2", available_hero_ids: Array = []) -> void:
	room_id = target_room
	my_seat = seat
	active_mode_id = mode_id
	last_processed_action_seq = -1
	var join_socket := socket
	var payload = {
		"action": "JOIN_DRAFT",
		"roomId": target_room,
		"seat": seat,
		"userId": user_id,
		"userName": user_name,
		"modeId": mode_id,
		"availableHeroIds": available_hero_ids,
		"masteryByHero": AuthManager.mastery_for_draft(),
		"isAdmin": AuthManager != null and AuthManager.is_admin(),
		"title": AuthManager.current_title if AuthManager else "",
		"avatarFrame": AuthManager.equipped_avatar_frame if AuthManager else "default",
		"profileBg": AuthManager.current_profile_bg if AuthManager else 0,
		"heroLevels": AuthManager.hero_levels.duplicate() if AuthManager else {},
		"equippedSkins": _get_equipped_skins_map()
	}
	if mode_id == "boss_coop": payload["pveRelics"] = AuthManager.boss_loadout.duplicate()
	if not AuthManager.current_user_id.is_empty() and not AuthManager.disable_session_save:
		var jwt := await AuthManager.expedition_jwt()
		if room_id != target_room or socket != join_socket or join_socket.get_ready_state() != WebSocketPeer.STATE_OPEN: return
		if not jwt.is_empty(): payload["accountJwt"] = jwt
	if not slots_data.is_empty():
		payload["slots"] = slots_data
	if seat_is_explicit:
		# An explicitly requested seat is only used for local multi-window debugging.
		payload["debugSeat"] = my_seat
	send_json(payload)
	save_active_match(target_room, seat, mode_id, slots_data, "draft")

func send_matchmaking_start(mode_id: String = "2v2", target_room_id: String = "") -> void:
	if not is_connected_to_server or socket.get_ready_state() != WebSocketPeer.STATE_OPEN:
		return
	var payload: Dictionary = {
		"action": "MATCHMAKING_START",
		"modeId": mode_id
	}
	if not target_room_id.is_empty():
		payload["roomId"] = target_room_id
	send_json(payload)
	print("[NetworkClient] Gửi MATCHMAKING_START tới Render server (mode: %s, room: %s)" % [mode_id, target_room_id])

func send_matchmaking_stop() -> void:
	if not is_connected_to_server or socket.get_ready_state() != WebSocketPeer.STATE_OPEN:
		return
	var payload: Dictionary = {
		"action": "MATCHMAKING_STOP"
	}
	send_json(payload)
	print("[NetworkClient] Gửi MATCHMAKING_STOP tới Render server")

func send_pick_hero(hero_id: int, hero_name: String = "") -> void:
	var h_level: int = AuthManager.get_hero_level(hero_id) if (AuthManager and AuthManager.has_method("get_hero_level")) else 1
	var h_skin_id: String = _get_hero_equipped_skin_id(hero_id)
	var mastery := AuthManager.mastery_display(hero_id)
	send_json({
		"action": "PICK_HERO",
		"roomId": room_id,
		"seat": my_seat,
		"heroId": hero_id,
		"heroName": hero_name,
		"heroLevel": h_level,
		"heroLevels": AuthManager.hero_levels.duplicate() if AuthManager else {},
		"skinId": h_skin_id,
		"masteryTier": mastery.masteryTier,
		"frameId": mastery.frameId,
		"equippedSkins": _get_equipped_skins_map()
	})

func send_hover_hero(hero_id: int, hero_name: String = "") -> void:
	if not is_connected_to_server or room_id.is_empty():
		return
	send_json({
		"action": "HOVER_HERO",
		"roomId": room_id,
		"seat": my_seat,
		"heroId": hero_id,
		"heroName": hero_name
	})

func update_debug_window_title(display_name: String = "") -> void:
	if not (OS.is_debug_build() or OS.has_feature("editor")):
		return
	var name_part = (" | " + display_name) if not display_name.is_empty() else ""
	DisplayServer.window_set_title("Đại Việt Chiến - [CỬA SỔ %d - GHẾ %d%s]" % [auto_instance_index, my_seat, name_part])

func save_active_match(target_room: String, seat: int, mode_id: String = "2v2", draft_slots: Array = [], phase := "battle") -> void:
	if screenshot_test_offline or target_room.is_empty() or seat < 1:
		return
	var slots_to_save: Array = draft_slots
	if slots_to_save.is_empty() and AppwriteMatchmaking != null:
		if AppwriteMatchmaking.draft_slots is Array and not AppwriteMatchmaking.draft_slots.is_empty():
			slots_to_save = AppwriteMatchmaking.draft_slots
		elif AppwriteMatchmaking.current_room is Dictionary and AppwriteMatchmaking.current_room.get("draft_slots", []) is Array:
			slots_to_save = AppwriteMatchmaking.current_room.get("draft_slots", [])
	var match_data := {
		"roomId": target_room,
		"seat": seat,
		"modeId": mode_id,
		"phase": phase,
		"draftSlots": slots_to_save,
		"timestamp": int(Time.get_unix_time_from_system())
	}
	var file = FileAccess.open(ACTIVE_MATCH_FILE, FileAccess.WRITE)
	if file:
		file.store_string(JSON.stringify(match_data))
		file.close()
		print("[NetworkClient] 💾 Đã lưu thông tin trận đấu: Phòng %s, Ghế %d (%s)" % [target_room, seat, mode_id])

func get_active_match() -> Dictionary:
	if screenshot_test_offline or not FileAccess.file_exists(ACTIVE_MATCH_FILE):
		return {}
	var file = FileAccess.open(ACTIVE_MATCH_FILE, FileAccess.READ)
	if not file:
		return {}
	var content = file.get_as_text()
	file.close()
	if content.is_empty():
		return {}
	var json = JSON.new()
	if json.parse(content) != OK:
		return {}
	var data = json.get_data()
	if not (data is Dictionary):
		return {}
	var ts = int(data.get("timestamp", 0))
	var now = int(Time.get_unix_time_from_system())
	if now - ts > ACTIVE_MATCH_TIMEOUT_SEC:
		clear_active_match()
		return {}
	return data

func has_active_match() -> bool:
	return not get_active_match().is_empty()

func clear_active_match() -> void:
	if screenshot_test_offline:
		return
	if FileAccess.file_exists(ACTIVE_MATCH_FILE):
		var da = DirAccess.open("user://")
		if da:
			da.remove("active_match.json")
		print("[NetworkClient] 🗑️ Đã xóa bản lưu trận đấu.")

func leave_room() -> void:
	room_id = ""
	last_processed_action_seq = -1
	last_state = {}
	clear_active_match()

func send_join_room(target_room: String, seat: int, players_data: Array = [], mode_id: String = "2v2") -> void:
	room_id = target_room
	my_seat = seat
	active_mode_id = mode_id
	last_processed_action_seq = -1
	save_active_match(target_room, seat, mode_id)
	var payload = {
		"action": "JOIN_ROOM",
		"roomId": target_room,
		"seat": seat,
		"heroId": "1",
		"modeId": mode_id
	}
	if not players_data.is_empty():
		payload["players"] = players_data
	send_json(payload)

func send_get_state() -> void:
	if room_id.is_empty():
		return
	send_json({
		"action": "GET_STATE",
		"roomId": room_id,
		"seat": my_seat
	})

func send_play_card(card_id: String, target_seat: int = 0, pha_tong_card_id: String = "") -> void:
	send_play_card_for_seat(my_seat, card_id, target_seat, 0, [], false, "", pha_tong_card_id)

func send_play_card_for_seat(seat_num: int, card_id: String, target_seat: int = 0, target_seat2: int = 0, target_seats: Array = [], recast: bool = false, lien_chau_card_id: String = "", pha_tong_card_id: String = "") -> void:
	var payload = {
		"action": "PLAY_CARD",
		"roomId": room_id,
		"seat": seat_num,
		"cardId": card_id,
		"targetSeat": target_seat
	}
	if target_seat2 > 0:
		payload["targetSeat2"] = target_seat2
	if not target_seats.is_empty():
		payload["targetSeats"] = target_seats
	if recast:
		payload["recast"] = true
	if not lien_chau_card_id.is_empty():
		payload["lienChauCardId"] = lien_chau_card_id
	if not pha_tong_card_id.is_empty():
		payload["phaTongCardId"] = pha_tong_card_id
	payload["thauThuyConvert"] = false
	send_json(payload)

func send_use_skill(skill_id: String, target_seat: int = 0, card_id: String = "", extra_data = null) -> void:
	var payload = {
		"action": "USE_SKILL",
		"roomId": room_id,
		"seat": my_seat,
		"skillId": skill_id,
		"targetSeat": target_seat
	}
	if not card_id.is_empty():
		payload["cardId"] = card_id
	if extra_data != null:
		if extra_data is Dictionary:
			for k in extra_data:
				payload[k] = extra_data[k]
			payload["extraData"] = extra_data
		elif extra_data is String and not extra_data.is_empty():
			payload["targetEquipId"] = extra_data
			payload["targetCardId"] = extra_data
			payload["extraData"] = extra_data
	send_json(payload)

func send_toggle_skill(skill_id: String) -> void:
	send_json({
		"action": "TOGGLE_SKILL",
		"roomId": room_id,
		"seat": my_seat,
		"skillId": skill_id
	})

func send_respond_action(accepted: bool, card_id: String = "", target_card_id: String = "", card_ids: Array = [], target_seat: int = 0, extra_payload: Dictionary = {}) -> void:
	var payload = {
		"action": "RESPOND_ACTION",
		"roomId": room_id,
		"seat": my_seat,
		"accepted": accepted,
		"cardId": card_id
	}
	if target_card_id != "":
		payload["targetCardId"] = target_card_id
	if not card_ids.is_empty():
		payload["cardIds"] = card_ids
	if target_seat > 0:
		payload["targetSeat"] = target_seat
	for k in extra_payload.keys():
		payload[k] = extra_payload[k]
	send_json(payload)

func send_discard_cards(card_ids: Array) -> void:
	send_json({
		"action": "DISCARD_CARDS",
		"roomId": room_id,
		"seat": my_seat,
		"cardIds": card_ids
	})

func send_end_turn() -> void:
	send_end_turn_for_seat(my_seat)

func send_end_turn_for_seat(seat_num: int) -> void:
	send_json({
		"action": "END_TURN",
		"roomId": room_id,
		"seat": seat_num
	})

func send_fast_forward_match() -> void:
	if room_id.is_empty():
		return
	send_json({
		"action": "FAST_FORWARD_MATCH",
		"roomId": room_id,
		"seat": my_seat
	})
