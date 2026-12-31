extends Node

var bgm_player: AudioStreamPlayer
var sfx_player: AudioStreamPlayer
var voice_player: AudioStreamPlayer

var clips: Dictionary = {}
var voice_cache: Dictionary = {}
var current_bgm_name: String = ""
var _hero_quote_active := false
var _pending_quotes: Array[Dictionary] = []
var _quote_played_at: Dictionary = {}
const QUOTE_REPEAT_MS := 45000
var voice_gap_ms := 15000
var _last_quote_started_ms := -15000

const AUDIO_SETTINGS_PATH := "user://audio_settings.cfg"

var bgm_volume: float = 0.80
var sfx_volume: float = 0.90
var voice_volume: float = 0.95
var is_muted: bool = false
var reduced_motion := false
var _reaction_cue_until := 0

signal audio_settings_changed

const SKILL_VOICE_KEYS := {
	"chế nỏ": "che_no",
	"cơ biến": "co_bien",
	"liên châu": "lien_chau",
	"xạ thuẫn": "xa_thuan",
	"phù trấn": "phu_tran",
	"hịch nghĩa": "hich_nghia",
	"uất khí": "uat_khi",
	"triều dâng": "trieu_dang",
	"lập làng": "lap_lang",
	"dũng nữ": "dung_nu",
	"thủ mục": "thu_muc",
	"trinh liệt": "trinh_liet",
	"bát nạ": "bat_na",
	"tiên phong": "tien_phong",
	"trận tiền": "tran_tien",
	"khởi binh": "khoi_binh",
	"huynh trưởng": "huynh_truong",
	"chiến tượng": "chien_tuong",
	"oai nhược": "oai_nhuoc",
	"dựng nước": "dung_nuoc",
	"xưng đế": "xung_de",
	"tùng nghĩa": "tung_nghia",
	"trung kiên": "trung_kien",
	"văn sách": "van_sach",
	"hán lâm": "han_lam",
	"trấn nam": "tran_nam",
	"hóa dân": "hoa_dan",
	"dạ trạch": "da_trach",
	"nỏ đỉnh": "no_dinh",
	"phục hổ": "phuc_ho",
	"an dân": "an_dan",
	"ẩn tích": "an_tich",
	"lực địch": "luc_dich",
	"hùng sức": "hung_suc",
	"trao bào": "trao_bao",
	"nhiếp chính": "nhiep_chinh",
	"thiên cảm": "thien_cam",
	"cải cách": "cai_cach",
	"bình sạn": "binh_san",
	"tây phu": "tay_phu",
	"dẫn cầu": "dan_cau",
	"thủy chiến": "thuy_chien",
	"định quốc": "dinh_quoc",
	"định triều": "dinh_trieu",
	"chuyên chế": "chuyen_che",
	"vạn an": "van_an",
	"đế nghiệp": "de_nghiep",
	"khoan giản": "khoan_gian",
	"chính thống": "chinh_thong",
	"khoan hòa": "khoan_hoa",
	"nam tấn": "nam_tan",
	"cát cứ": "cat_cu",
	"cố thủ": "co_thu",
	"hồi hồ": "hoi_ho",
	"phòng duyện": "phong_duyen",
	"liệt chiến": "liet_chien",
	"nghĩa tử": "nghia_tu",
	"dưỡng binh": "duong_binh",
	"tế giang": "te_giang",
	"ưu thiếp": "uu_thiep",
	"cờ lau": "co_lau",
	"thu phục": "thu_phuc",
	"vạn thắng": "van_thang",
	"trữ quân": "tru_quan",
	"cột kinh": "cot_kinh",
	"trung tiết": "trung_tiet",
	"cận vệ": "can_ve",
	"tận trung": "tan_trung",
	"bao lăm": "bao_lam",
	"trấn thủ": "tran_thu",
	"phá tống": "pha_tong",
	"thân chinh": "than_chinh",
	"bạo nộ": "bao_no",
	"ngọa triều": "ngoa_trieu",
	"phò tá": "pho_ta",
	"mưu định": "muu_dinh",
	"dời đô": "doi_do",
	"thái bình": "thai_binh",
	"phạt chăm": "phat_cham",
	"thang mộc": "thang_moc",
	"giải ách": "giai_ach",
	"nam quốc sơn hà": "nam_quoc_son_ha",
	"đoạt vị": "doat_vi",
	"xưng vương": "xung_vuong",
	"nghịch ý": "nghich_y"
}

const FEMALE_SKILL_VOICE_KEYS := {
	"triều dâng": true, "trieu_dang": true,
	"dũng nữ": true, "dung_nu": true,
	"trinh liệt": true, "trinh_liet": true,
	"tiên phong": true, "tien_phong": true,
	"chiến tượng": true, "chien_tuong": true,
	"bát nạ": true, "bat_na": true,
	"trao bào": true, "trao_bao": true,
	"nhiếp chính": true, "nhiep_chinh": true,
	"thiên cảm": true, "thien_cam": true,
	"oai nhược": true, "oai_nhuoc": true,
	"dựng nước": true, "dung_nuoc": true,
	"xưng đế": true, "xung_de": true,
	"khởi binh": true, "khoi_binh": true,
	"huynh trưởng": true, "huynh_truong": true,
	"thủ mục": true, "thu_muc": true
}

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS

	bgm_player = AudioStreamPlayer.new()
	bgm_player.bus = "Master"
	bgm_player.volume_db = -8.0
	add_child(bgm_player)

	sfx_player = AudioStreamPlayer.new()
	sfx_player.bus = "Master"
	sfx_player.volume_db = 0.0
	add_child(sfx_player)

	voice_player = AudioStreamPlayer.new()
	voice_player.bus = "Master"
	voice_player.volume_db = 2.0
	add_child(voice_player)
	voice_player.finished.connect(_on_voice_finished)

	_load_audio_settings()
	_preload_audio()

func _load_audio_settings() -> void:
	var cfg := ConfigFile.new()
	if cfg.load(AUDIO_SETTINGS_PATH) == OK:
		bgm_volume = clampf(float(cfg.get_value("audio", "bgm_volume", 0.80)), 0.0, 1.0)
		sfx_volume = clampf(float(cfg.get_value("audio", "sfx_volume", 0.90)), 0.0, 1.0)
		voice_volume = clampf(float(cfg.get_value("audio", "voice_volume", 0.95)), 0.0, 1.0)
		is_muted = bool(cfg.get_value("audio", "is_muted", false))
		reduced_motion = bool(cfg.get_value("display", "reduced_motion", false))
	_apply_bgm_volume()

func _save_audio_settings() -> void:
	var cfg := ConfigFile.new()
	cfg.set_value("audio", "bgm_volume", bgm_volume)
	cfg.set_value("audio", "sfx_volume", sfx_volume)
	cfg.set_value("audio", "voice_volume", voice_volume)
	cfg.set_value("audio", "is_muted", is_muted)
	cfg.set_value("display", "reduced_motion", reduced_motion)
	cfg.save(AUDIO_SETTINGS_PATH)

func set_reduced_motion(enabled: bool) -> void:
	reduced_motion = enabled
	_save_audio_settings()

func _effective_volume_db(base_db: float, level_01: float) -> float:
	if is_muted or level_01 <= 0.001:
		return -80.0
	return clampf(base_db + linear_to_db(clampf(level_01, 0.001, 1.0)), -80.0, 12.0)

func _apply_bgm_volume() -> void:
	if bgm_player:
		var duck_db := -6.0 if voice_player and voice_player.playing else 0.0
		bgm_player.volume_db = _effective_volume_db(-8.0 + duck_db, bgm_volume)
		bgm_player.stream_paused = is_muted or bgm_volume <= 0.001

func _update_active_channel_players(channel: String, base_db: float, level_01: float) -> void:
	var target_db := _effective_volume_db(base_db, level_01)
	for child in get_children():
		if child is AudioStreamPlayer and child.has_meta("audio_channel") and str(child.get_meta("audio_channel")) == channel:
			child.volume_db = target_db
			if is_muted or level_01 <= 0.001:
				child.stop()
				child.queue_free()

func set_bgm_volume(level_01: float) -> void:
	bgm_volume = clampf(level_01, 0.0, 1.0)
	_apply_bgm_volume()
	_save_audio_settings()
	audio_settings_changed.emit()

func set_sfx_volume(level_01: float) -> void:
	sfx_volume = clampf(level_01, 0.0, 1.0)
	_update_active_channel_players("sfx", 0.0, sfx_volume)
	_save_audio_settings()
	audio_settings_changed.emit()

# SUA-LOI-20261231: voice/sfx player co the da freed khi chuyen scene,
# tao lai truoc khi doc playing/stream hay stop/gan volume.
func _ensure_voice_player() -> void:
	if not is_instance_valid(voice_player):
		voice_player = AudioStreamPlayer.new()
		voice_player.bus = "Master"
		voice_player.volume_db = 2.0
		add_child(voice_player)
		voice_player.finished.connect(_on_voice_finished)

func _ensure_sfx_player() -> void:
	if not is_instance_valid(sfx_player):
		sfx_player = AudioStreamPlayer.new()
		sfx_player.bus = "Master"
		sfx_player.volume_db = 0.0
		add_child(sfx_player)

func set_voice_volume(level_01: float) -> void:
	_ensure_voice_player()
	voice_volume = clampf(level_01, 0.0, 1.0)
	voice_player.volume_db = _effective_volume_db(2.0, voice_volume)
	if voice_volume <= 0.001:
		stop_battle_voice()
	_apply_bgm_volume()
	_save_audio_settings()
	audio_settings_changed.emit()

func set_muted(muted: bool) -> void:
	_ensure_voice_player()
	is_muted = muted
	if is_muted:
		stop_battle_voice()
	_apply_bgm_volume()
	_update_active_channel_players("sfx", 0.0, sfx_volume)
	voice_player.volume_db = _effective_volume_db(2.0, voice_volume)
	_save_audio_settings()
	audio_settings_changed.emit()

func toggle_mute() -> bool:
	set_muted(not is_muted)
	return is_muted

func _preload_audio() -> void:
	var list = [
		"sfx_slash", "sfx_damage", "sfx_parry", "sfx_skill",
		"sfx_card_draw", "sfx_card_select", "sfx_victory",
		"sfx_exp_tick", "sfx_exp_fill", "sfx_levelup"
	]
	for name in list:
		var path = "res://assets/audio/%s.wav" % name
		if ResourceLoader.exists(path):
			var stream = load(path)
			clips[name] = stream
	for cue in ["bgm_field", "bgm_battle_theme_a", "sfx_cancel", "sfx_defeat", "sfx_opening", "sfx_match", "sfx_chain"]:
		var path := "res://assets/audio/%s.ogg" % cue
		if ResourceLoader.exists(path):
			var stream := load(path) as AudioStreamOggVorbis
			if stream:
				stream.loop = str(cue).begins_with("bgm_")
				clips["bgm_battle" if cue == "bgm_battle_theme_a" else cue] = stream
	var lobby_stream := load("res://assets/audio/bgm_market_day.mp3") as AudioStreamMP3
	if lobby_stream:
		lobby_stream.loop = true
		clips["bgm_court"] = lobby_stream
	else:
		push_error("Lobby music could not be loaded")
	if not clips.has("bgm_battle"):
		push_error("Battle music could not be loaded")

func play_bgm(music_name: String = "bgm_battle") -> void:
	if clips.has(music_name) and bgm_player:
		var next_stream: AudioStream = clips[music_name]
		if bgm_player.stream != next_stream or current_bgm_name != music_name or not bgm_player.playing:
			# Stop first so a persistent AudioManager cannot keep the previous
			# scene's music audible while the new stream is being swapped in.
			bgm_player.stop()
			bgm_player.stream = next_stream
			current_bgm_name = music_name
			bgm_player.play()
			print("[AudioManager] BGM=%s stream=%s" % [music_name, next_stream.resource_path])
		_apply_bgm_volume()

func stop_bgm() -> void:
	if bgm_player and bgm_player.playing:
		bgm_player.stop()
	current_bgm_name = ""

func play_sfx(name: String, vol_db: float = 0.0) -> void:
	play_sfx_with_pitch(name, 1.0, vol_db)

func play_reaction_cue() -> void:
	if is_muted or sfx_volume <= 0.001:
		return
	stop_lobby_quote()
	_reaction_cue_until = Time.get_ticks_msec() + 320
	play_sfx_with_pitch("sfx_exp_tick", 1.25, -2.0)

func play_slash() -> void:
	play_sfx("sfx_slash", 2.0)

func play_damage() -> void:
	play_sfx("sfx_damage", 1.0)

func play_hurt() -> void:
	play_damage()

func play_defeat() -> void:
	play_sfx("sfx_defeat")

func play_parry() -> void:
	play_sfx("sfx_parry", 2.0)

func play_skill() -> void:
	play_sfx("sfx_skill", 1.0)

func play_card_draw() -> void:
	play_sfx("sfx_card_draw", -2.0)

func play_card_select() -> void:
	play_sfx("sfx_card_select", -3.0)

func play_card_cancel() -> void:
	play_sfx("sfx_cancel", -3.0)

func play_card_sound(card_name: String, is_female: bool = false) -> void:
	play_voice(card_name, is_female)

func play_victory() -> void:
	play_sfx("sfx_victory", 3.0)

func play_sfx_with_pitch(name: String, pitch: float = 1.0, vol_db: float = 0.0) -> void:
	if is_muted or sfx_volume <= 0.001:
		return
	if clips.has(name):
		var p = AudioStreamPlayer.new()
		p.set_meta("audio_channel", "sfx")
		p.stream = clips[name]
		p.pitch_scale = pitch
		if name != "sfx_exp_tick" and Time.get_ticks_msec() < _reaction_cue_until:
			vol_db -= 8.0
		p.volume_db = _effective_volume_db(vol_db, sfx_volume)
		add_child(p)
		p.play()
		p.finished.connect(p.queue_free)

func play_exp_tick(pitch: float = 1.0, vol_db: float = 0.0) -> void:
	play_sfx_with_pitch("sfx_exp_tick", pitch, vol_db)

func play_exp_fill(vol_db: float = 0.0) -> void:
	play_sfx("sfx_exp_fill", vol_db)

func play_levelup(vol_db: float = 2.0) -> void:
	play_sfx("sfx_levelup", vol_db)

func play_voice(card_or_skill_name: String, is_female: bool = false) -> void:
	var key = _normalize_voice_key(card_or_skill_name)
	var raw_lower = card_or_skill_name.to_lower().strip_edges()
	var effective_female = is_female or FEMALE_SKILL_VOICE_KEYS.has(raw_lower) or FEMALE_SKILL_VOICE_KEYS.has(key)
	var path := _voice_path(key, effective_female)
	if path.is_empty():
		return
	_ensure_voice_player()
	if _hero_quote_active and voice_player.playing:
		_queue_quote_path(path, "")
		return
	if not voice_cache.has(path):
		voice_cache[path] = load(path)
	_play_voice_stream(voice_cache[path])

func play_lobby_quote(hero_id: int, quote_index: int) -> float:
	if _hero_quote_active:
		return 0.0
	var path := "res://assets/audio/Voice/lobby_%d_%d.wav" % [hero_id, quote_index]
	if not ResourceLoader.exists(path):
		if not AuthManager.mastery_claimed(hero_id, 4): return 0.0
		path = "res://assets/audio/hero_quotes/%s.ogg" % HeroDatabase.get_hero(hero_id).slug
		if not ResourceLoader.exists(path): return 0.0
	return _play_voice_stream(load(path) as AudioStream, true)

func play_hero_quote(identifier: String, fallback_name: String = "") -> void:
	if is_muted or voice_volume <= 0.001:
		return
	var key := identifier.to_lower().trim_prefix("hero_")
	var id := key.to_int() if key.is_valid_int() else HeroDatabase.get_hero_id_by_avatar_path(key)
	if not HeroDatabase.hero_dict.has(id):
		return
	var path := "res://assets/audio/hero_quotes/%s.ogg" % HeroDatabase.hero_dict[id]["slug"]
	if not ResourceLoader.exists(path):
		return
	_play_quote_path(path, fallback_name, HeroDatabase.is_female_hero(id))

func play_hero_battle_quote(hero_id: int, context: String, fallback_name: String = "") -> void:
	if is_muted or voice_volume <= 0.001 or hero_id <= 0:
		return
	if not context in ["slash", "trick", "dodge", "skill", "kill", "mvp"]:
		return
	var path := "res://assets/audio/hero_battle_quotes/%d_%s.ogg" % [hero_id, context]
	if not ResourceLoader.exists(path):
		if context == "skill" or context == "mvp":
			play_hero_quote("HERO_%d" % hero_id, fallback_name)
		return
	_play_quote_path(path, fallback_name, HeroDatabase.is_female_hero(hero_id))

func _play_quote_path(path: String, fallback_name: String, is_female: bool) -> void:
	var now := Time.get_ticks_msec()
	var fallback_path := _voice_path(_normalize_voice_key(fallback_name), is_female)
	if now - _last_quote_started_ms < voice_gap_ms:
		_queue_quote_path(fallback_path, "")
		return
	if _quote_played_at.has(path) and now - int(_quote_played_at[path]) < QUOTE_REPEAT_MS:
		_queue_quote_path(fallback_path, "")
		return
	if _hero_quote_active and voice_player.playing:
		if voice_player.stream.resource_path == path:
			_queue_quote_path(fallback_path, "")
			return
		for pending in _pending_quotes:
			if pending.path == path:
				_queue_quote_path(fallback_path, "")
				return
		_queue_quote_path(path, fallback_path)
	else:
		_hero_quote_active = _play_voice_stream(load(path), true) > 0.0
		if _hero_quote_active:
			_quote_played_at[path] = now

func _queue_quote_path(path: String, fallback_path: String) -> void:
	if path.is_empty():
		return
	if _hero_quote_active and voice_player.playing:
		if _pending_quotes.size() >= 2:
			_pending_quotes.pop_front()
		_pending_quotes.append({"path": path, "fallback_path": fallback_path, "expires": Time.get_ticks_msec() + 4000})
	else:
		_hero_quote_active = _play_voice_stream(load(path)) > 0.0

func _on_voice_finished() -> void:
	_hero_quote_active = false
	while not _pending_quotes.is_empty():
		var pending: Dictionary = _pending_quotes.pop_front()
		if Time.get_ticks_msec() <= pending.expires:
			var path: String = pending.path
			var is_quote := path.begins_with("res://assets/audio/hero_") and path.ends_with(".ogg")
			var now := Time.get_ticks_msec()
			if is_quote and (now - _last_quote_started_ms < voice_gap_ms or (_quote_played_at.has(path) and now - int(_quote_played_at[path]) < QUOTE_REPEAT_MS)):
				path = str(pending.get("fallback_path", ""))
			if path.is_empty():
				continue
			_hero_quote_active = _play_voice_stream(load(path), is_quote and path == pending.path) > 0.0
			if _hero_quote_active:
				if is_quote and path == pending.path:
					_quote_played_at[path] = now
				return
	_apply_bgm_volume()

func stop_battle_voice() -> void:
	_ensure_voice_player()
	_pending_quotes.clear()
	_hero_quote_active = false
	voice_player.stop()
	_apply_bgm_volume()

func _play_voice_stream(stream: AudioStream, is_quote := false) -> float:
	if not stream or is_muted or voice_volume <= 0.001:
		return 0.0
	_ensure_voice_player()
	var now := Time.get_ticks_msec()
	if is_quote and now - _last_quote_started_ms < voice_gap_ms:
		return 0.0
	voice_player.stream = stream
	voice_player.volume_db = _effective_volume_db(2.0, voice_volume)
	voice_player.play()
	if is_quote:
		_last_quote_started_ms = now
	_apply_bgm_volume()
	return stream.get_length()

func stop_lobby_quote() -> void:
	_ensure_voice_player()
	if voice_player.playing and not _hero_quote_active and (voice_player.stream.resource_path.get_file().begins_with("lobby_") or voice_player.stream.resource_path.begins_with("res://assets/audio/hero_quotes/")):
		voice_player.stop()
		_apply_bgm_volume()

func play_voice_for_hero(card_or_skill_name: String, hero_identifier) -> void:
	var is_fem := false
	var hero_db = get_node_or_null("/root/HeroDatabase")
	if hero_db and hero_db.has_method("is_female_hero"):
		is_fem = hero_db.is_female_hero(hero_identifier)
	play_voice(card_or_skill_name, is_fem)

func has_voice(card_or_skill_name: String) -> bool:
	return not _voice_path(_normalize_voice_key(card_or_skill_name)).is_empty()

func _voice_path(key: String, prefer_female: bool = false) -> String:
	if key.is_empty():
		return ""
	var variants := [key + "_female", key] if prefer_female else [key, key + "_female"]
	for variant in variants:
		for folder in ["Voice", "voice"]:
			var path := "res://assets/audio/%s/%s.wav" % [folder, variant]
			if ResourceLoader.exists(path):
				return path
	return ""

func _normalize_voice_key(raw_name: String) -> String:
	var n = raw_name.to_lower().strip_edges()
	if SKILL_VOICE_KEYS.has(n):
		return str(SKILL_VOICE_KEYS[n])
	if ("thủy" in n or "thuy" in n) and ("trảm" in n or "tram" in n): return "tram_thuy"
	elif "đại hồng thủy" in n or "dai hong thuy" in n: return "dai_hong_thuy"
	# Only the actual fire slash card uses the Trảm Hỏa voice. Equipment such as
	# Hỏa Mai Tây Sơn must not fall through to this generic substring match.
	elif ("hỏa" in n or "hoa" in n) and ("trảm" in n or "tram" in n): return "tram_hoa"
	elif ("lôi" in n or "loi" in n) and ("trảm" in n or "tram" in n): return "tram_loi"
	elif "trầm ảo" in n or "tram ao" in n or "sa bẫy" in n or "sa bay" in n: return "tram_ao_sa_bay"
	elif "trảm" in n or "tram" in n: return "tram"
	elif n == "đỡ" or n == "do": return "do"
	elif "bánh chưng" in n or "banh chung" in n: return "banh_chung"
	elif "rượu" in n or "ruou" in n: return "hu_ruou"
	elif "tiến thoái" in n or "tien thoai" in n: return "tien_thoai"
	elif "giáp đồng" in n or "giap dong" in n: return "giap_dong_son_vi"
	elif "khiên mây" in n or "khien may" in n: return "khien_may_ben"
	elif "áo bào" in n or "ao bao" in n: return "ao_bao_hoang_toc"
	elif "nỏ thần" in n or "no than" in n: return "no_than_kim_quy"
	elif "song cung" in n or "muong nha" in n: return "song_cung_muong_nha"
	elif "thuận thiên" in n or "thuan thien" in n: return "kiem_thuan_thien"
	elif "trường đao" in n or "truong dao" in n: return "truong_dao_nam_son"
	elif "thương ngâu" in n or "thuong ngau" in n or "lãng bạc" in n or "lang bac" in n: return "thuong_ngau_lang_bac"
	elif "súng thần công" in n or "sung than cong" in n or "hồ triều" in n or "ho trieu" in n: return "sung_than_cong_ho_trieu"
	elif "voi chiến" in n or "voi chien" in n: return "voi_chien_dai_viet"
	elif "ngựa trắng" in n or "ngua trang" in n: return "ngua_trang_thuan_nong"
	elif "diệu kế" in n or "dieu ke" in n: return "dieu_ke_pha_muu"
	elif "vô trung" in n or "dụng binh" in n or "dung binh" in n: return "dung_binh_nhu_than"
	elif "vườn không" in n or "vuon khong" in n or "rút ván" in n: return "vuon_khong_nha_trong"
	elif "đột kích" in n or "dot kich" in n or "trộm lương" in n or "dắt dê" in n: return "dot_kich_trom_luong"
	elif "xích tâm" in n or "xich tam" in n: return "xich_tam_toa"
	elif "huyết chiến" in n or "huyet chien" in n: return "huyet_chien"
	elif "quyết đấu" in n or "thách đấu" in n or "thach dau" in n: return "thach_dau"
	elif "mưa tên" in n or "vạn tiễn" in n or "mua ten" in n: return "mua_ten_lien_chau"
	elif "giặc tới" in n or "giac toi" in n: return "giac_toi"
	elif "bãi cọc bạch đằng" in n or "bai coc bach dang" in n: return "bai_coc_bach_dang"
	elif "cọc ngầm" in n or "coc ngam" in n: return "bai_coc_ngam"
	elif "mở kho" in n or "mo kho" in n: return "mo_kho_cuu_te"
	elif "thủy triều rút" in n or "thuy trieu rut" in n: return "thuy_trieu_rut"
	elif "mượn gươm" in n or "muon guom" in n: return "muon_guom_diet_dich"
	elif "mở yến tiệc" in n or "mo yen tiec" in n: return "mo_yen_tiec"
	elif "hịch tướng sĩ" in n or "hich tuong si" in n: return "hich_tuong_si"
	elif "trống đồng" in n or "trong dong" in n: return "trong_dong_dong_son"
	elif "cắt lương" in n or "cat luong" in n or "cắt đường" in n or "cat duong" in n: return "cat_duong_luong"
	return ""
