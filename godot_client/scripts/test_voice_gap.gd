extends SceneTree

func _initialize() -> void:
	call_deferred("_run")
	create_timer(20).timeout.connect(func(): quit(1))

func _finish_voice(audio: Node) -> void:
	audio.voice_player.stop()
	audio._on_voice_finished()

func _run() -> void:
	var audio = root.get_node("AudioManager")
	audio.is_muted = false
	audio.voice_volume = 1.0
	audio.voice_gap_ms = 15000
	audio.stop_battle_voice()
	audio._quote_played_at.clear()
	audio._last_quote_started_ms = Time.get_ticks_msec() - audio.voice_gap_ms
	# Use existing hero clips; no generated battle voice files are needed.
	var quote := "res://assets/audio/hero_quotes/cao_lo.ogg"
	var female_quote := "res://assets/audio/hero_quotes/le_chan.ogg"
	audio._play_quote_path(quote, "Trảm", false)
	assert(audio.voice_player.playing and audio.voice_player.stream.resource_path == quote)
	var quote_started: int = audio._last_quote_started_ms
	# During a quote, a suppressed quote becomes a queued card name.
	audio._play_quote_path(quote, "Trảm", false)
	assert(audio._pending_quotes.size() == 1)
	assert(str(audio._pending_quotes[0].path).ends_with("/tram.wav"))
	_finish_voice(audio)
	assert(audio.voice_player.playing and audio.voice_player.stream.resource_path.ends_with("/tram.wav"))
	assert(audio._last_quote_started_ms == quote_started)
	_finish_voice(audio)
	# Different heroes and skills also fall back inside the global 15s window.
	audio._play_quote_path(female_quote, "Đỡ", true)
	assert(audio.voice_player.playing and audio.voice_player.stream.resource_path.ends_with("/do_female.wav"))
	assert(not audio._quote_played_at.has(female_quote))
	_finish_voice(audio)
	audio._play_quote_path(quote, "Chế Nỏ", false)
	assert(audio.voice_player.playing and audio.voice_player.stream.resource_path.ends_with("/che_no.wav"))
	_finish_voice(audio)
	# Ordinary card names never consume or extend the quote cooldown.
	audio.play_voice("Trảm")
	assert(audio.voice_player.playing and audio.voice_player.stream.resource_path.ends_with("/tram.wav"))
	audio.play_voice("Đỡ", true)
	assert(audio.voice_player.stream.resource_path.ends_with("/do_female.wav"))
	assert(audio._last_quote_started_ms == quote_started)
	audio.stop_battle_voice()
	# The same clip remains blocked for 45s, even once the 15s gap expires.
	audio._last_quote_started_ms = Time.get_ticks_msec() - audio.voice_gap_ms
	audio._play_quote_path(quote, "Trảm", false)
	assert(audio.voice_player.playing and audio.voice_player.stream.resource_path.ends_with("/tram.wav"))
	audio.stop_battle_voice()
	# A different clip can speak after 15s; a card immediately before it cannot delay it.
	audio.play_voice("Trảm")
	audio._play_quote_path(female_quote, "Đỡ", true)
	assert(audio.voice_player.playing and audio.voice_player.stream.resource_path == female_quote)
	audio.stop_battle_voice()
	audio._last_quote_started_ms = Time.get_ticks_msec() - audio.voice_gap_ms
	audio._quote_played_at[quote] = Time.get_ticks_msec() - audio.QUOTE_REPEAT_MS
	audio._play_quote_path(quote, "Trảm", false)
	assert(audio.voice_player.playing and audio.voice_player.stream.resource_path == quote)
	# Direct card calls during a quote must be read after it finishes.
	audio.play_voice("Đỡ", true)
	_finish_voice(audio)
	assert(audio.voice_player.playing and audio.voice_player.stream.resource_path.ends_with("/do_female.wav"))
	audio.stop_battle_voice()
	audio.is_muted = true
	audio._play_quote_path(quote, "Trảm", false)
	assert(not audio.voice_player.playing)
	audio.voice_player.stream = null
	audio.voice_cache.clear()
	audio.stop_bgm()
	audio.bgm_player.stream = null
	await create_timer(0.2).timeout
	print("PASS quote-only 15s gap, 45s repeat guard, male/female card and skill fallback, queue and mute")
	quit()
